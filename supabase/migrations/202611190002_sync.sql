begin;
-- Additive migration: no data replacement; old APK RPCs remain available.
create table public.sp_revisions (
 "inventoryId" uuid primary key references public.sp_inventories(id) on delete cascade,
 catalog bigint not null default 0, inventory bigint not null default 0, people bigint not null default 0
);
insert into public.sp_revisions("inventoryId") select id from public.sp_inventories;
alter table public.sp_revisions enable row level security;
revoke all on public.sp_revisions from public, anon, authenticated;
create function public.sp_touch_revision() returns trigger language plpgsql security definer set search_path='' as $$
declare inv uuid; bucket text:=TG_ARGV[0];
begin
 if TG_OP='DELETE' then inv:=OLD."inventoryId"; else inv:=NEW."inventoryId"; end if;
 insert into public.sp_revisions("inventoryId") values(inv) on conflict do nothing;
 update public.sp_revisions set catalog=catalog+case when bucket='catalog' then 1 else 0 end,
 inventory=inventory+case when bucket='inventory' then 1 else 0 end,
 people=people+case when bucket='people' then 1 else 0 end where "inventoryId"=inv;
 if TG_OP='UPDATE' and OLD."inventoryId" is distinct from NEW."inventoryId" then
  update public.sp_revisions set catalog=catalog+1,inventory=inventory+1,people=people+1 where "inventoryId"=OLD."inventoryId";
 end if;
 return null;
end $$;
revoke all on function public.sp_touch_revision() from public, anon, authenticated;
create trigger revision_changed after insert or update or delete on public.sp_filaments for each row execute function public.sp_touch_revision('catalog');
create trigger revision_changed after insert or update or delete on public.sp_colors for each row execute function public.sp_touch_revision('catalog');
create trigger revision_changed after insert or update or delete on public.sp_spools for each row execute function public.sp_touch_revision('inventory');
create trigger revision_changed after insert or update or delete on public.sp_nfc for each row execute function public.sp_touch_revision('inventory');
create trigger revision_changed after insert or update or delete on public.sp_events for each row execute function public.sp_touch_revision('inventory');
create trigger revision_changed after insert or update or delete on public.sp_members for each row execute function public.sp_touch_revision('people');
create trigger revision_changed after insert or update or delete on public.sp_places for each row execute function public.sp_touch_revision('people');
create function public.sp_sync(p_inventory uuid default null,p_known jsonb default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare rev jsonb; result jsonb; ids uuid[];
begin
 -- Bootstrap inventory discovery and data in a single round trip.
 select array_agg("inventoryId") into ids from public.sp_members where id=auth.uid();
 if coalesce(cardinality(ids),0)<>1 or (p_inventory is not null and p_inventory<>ids[1]) then
  raise exception 'Tu cuenta debe estar asociada a un inventario. Revisa tu acceso.' using errcode='42501';
 end if;
 p_inventory:=ids[1];
 select jsonb_build_object('catalog',catalog::text,'inventory',inventory::text,'people',people::text) into rev from public.sp_revisions where "inventoryId"=p_inventory;
 rev:=coalesce(rev,'{"catalog":"0","inventory":"0","people":"0"}'::jsonb);
 result:=jsonb_build_object('inventoryId',p_inventory,'revisions',rev);
 if p_known->>'catalog' is distinct from rev->>'catalog' then result:=result||jsonb_build_object('filaments',(select coalesce(jsonb_agg(to_jsonb(f)-'inventoryId'||jsonb_build_object('colors',
   (select coalesce(jsonb_agg(jsonb_build_object('hex',c.hex,'name',c.name) order by position),'[]') from public.sp_colors c where c."inventoryId"=p_inventory and c."filamentId"=f.id)) order by f.id),'[]') from public.sp_filaments f where "inventoryId"=p_inventory)); end if;
 if p_known->>'inventory' is distinct from rev->>'inventory' then result:=result||jsonb_build_object('spools',(select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(s)-'inventoryId')||jsonb_build_object('nfcUids',
   (select coalesce(jsonb_agg(uid order by uid),'[]') from public.sp_nfc n where n."inventoryId"=p_inventory and n."spoolId"=s.id)) order by s."createdAt",s.id),'[]') from public.sp_spools s where "inventoryId"=p_inventory)); end if;
 if p_known->>'people' is distinct from rev->>'people' then result:=result||jsonb_build_object('users',(select coalesce(jsonb_agg(to_jsonb(x)-'inventoryId' order by name,id),'[]') from public.sp_members x where "inventoryId"=p_inventory),
 'places',(select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(x)-'inventoryId') order by name,id),'[]') from public.sp_places x where "inventoryId"=p_inventory)); end if;
 return result;
end $$;
revoke all on function public.sp_sync(uuid,jsonb) from public,anon;
grant execute on function public.sp_sync(uuid,jsonb) to authenticated;
create index sp_events_by_spool on public.sp_events("inventoryId","spoolId",at,id);
create function public.sp_history(p_inventory uuid,p_spool uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(e)-'inventoryId') order by at,id),'[]') from public.sp_events e where "inventoryId"=p_inventory and "spoolId"=p_spool);
end $$;
revoke all on function public.sp_history(uuid,uuid) from public,anon;
grant execute on function public.sp_history(uuid,uuid) to authenticated;
create function public.sp_apply_command(p_inventory uuid,p_command jsonb,p_expected jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); kind text:=p_command->>'type'; f jsonb; color jsonb; i integer:=0;
 sid uuid; fid uuid; loc uuid; tag text; old public.sp_spools%rowtype; current_profile jsonb;
 fmt boolean; qty text;
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 -- Serialize small-inventory writes, including UID claims and catalog edits.
 perform 1 from public.sp_inventories where id=p_inventory for update;
 if kind='saveFilament' then
  f:=p_command->'filament'; fid:=(f->>'id')::uuid;
  select to_jsonb(profile_row)-'inventoryId'||jsonb_build_object('colors',(select coalesce(jsonb_agg(jsonb_build_object('hex',c.hex,'name',c.name) order by position),'[]') from public.sp_colors c where c."inventoryId"=p_inventory and c."filamentId"=fid)) into current_profile from public.sp_filaments profile_row where profile_row."inventoryId"=p_inventory and profile_row.id=fid;
  if current_profile is distinct from p_expected then raise exception 'El filamento ha cambiado. Recarga antes de editar.' using errcode='40001'; end if;
  if jsonb_typeof(f->'colors') is distinct from 'array' or jsonb_array_length(f->'colors')<1 then raise exception 'Añade al menos un color.'; end if;
  if f->>'distribution'='unicolor' and jsonb_array_length(f->'colors')<>1 then raise exception 'Un perfil sólido necesita un color.'; end if;
  insert into public.sp_filaments("inventoryId",id,brand,material,variant,name,"nameEn",distribution,translucent,sample)
   values(p_inventory,fid,trim(f->>'brand'),trim(f->>'material'),trim(coalesce(f->>'variant','')),trim(f->>'name'),trim(coalesce(f->>'nameEn','')),f->>'distribution',(f->>'translucent')::boolean,(f->>'sample')::boolean)
   on conflict ("inventoryId",id) do update set brand=excluded.brand,material=excluded.material,variant=excluded.variant,name=excluded.name,"nameEn"=excluded."nameEn",distribution=excluded.distribution,translucent=excluded.translucent,sample=excluded.sample;
  delete from public.sp_colors where "inventoryId"=p_inventory and "filamentId"=fid;
  for color in select value from jsonb_array_elements(f->'colors') loop
   insert into public.sp_colors values(p_inventory,fid,i,upper(color->>'hex'),trim(coalesce(color->>'name',''))); i:=i+1;
  end loop;
 elsif kind='deleteFilament' then
  fid:=(p_command->>'id')::uuid;
  select to_jsonb(profile_row)-'inventoryId'||jsonb_build_object('colors',(select coalesce(jsonb_agg(jsonb_build_object('hex',c.hex,'name',c.name) order by position),'[]') from public.sp_colors c where c."inventoryId"=p_inventory and c."filamentId"=fid)) into current_profile from public.sp_filaments profile_row where profile_row."inventoryId"=p_inventory and profile_row.id=fid;
  if current_profile is distinct from p_expected then raise exception 'El filamento ha cambiado. Recarga antes de eliminar.' using errcode='40001'; end if;
  delete from public.sp_filaments where "inventoryId"=p_inventory and id=fid;
 elsif kind='rename' then
  update public.sp_members set name=trim(p_command->>'name') where "inventoryId"=p_inventory and id=actor;
  update public.sp_places set name=trim(p_command->>'name') where "inventoryId"=p_inventory and "userId"=actor;
 elsif kind='createSpool' then
  insert into public.sp_spools("inventoryId","filamentId","locationId",mounted,amount)
   values(p_inventory,(p_command->>'filamentId')::uuid,(p_command->>'locationId')::uuid,(p_command->>'mounted')::boolean,p_command->>'amount') returning id into sid;
  for tag in select value from jsonb_array_elements_text(coalesce(p_command->'nfcUids','[]')) loop
   tag:=upper(regexp_replace(tag,'[:\s-]','','g'));
   insert into public.sp_nfc values(p_inventory,tag,sid);
  end loop;
  insert into public.sp_events("inventoryId","spoolId","actorId",type,"to") values(p_inventory,sid,actor,'alta',(p_command->>'locationId')::uuid);
 elsif kind in ('updateSpool','retire','linkNfc') then
  sid:=(p_command->>'id')::uuid;
  select * into old from public.sp_spools where "inventoryId"=p_inventory and id=sid;
  if not found then raise exception 'No se encuentra la bobina.'; end if;
  if old."retiredAt" is not null then raise exception 'Esta bobina ya está retirada.'; end if;
  if old.version is distinct from (p_command->>'version')::integer then raise exception 'La bobina ha cambiado. Recarga antes de editar.' using errcode='40001'; end if;
  if kind='linkNfc' then
   tag:=upper(regexp_replace(p_command->>'uid','[:\s-]','','g'));
   insert into public.sp_nfc values(p_inventory,tag,sid);
   insert into public.sp_events("inventoryId","spoolId","actorId",type,detail) values(p_inventory,sid,actor,'edición','Etiqueta NFC asociada: '||tag);
  elsif kind='retire' then
   update public.sp_spools set "retiredAt"=now(),"retiredBy"=actor,reason=p_command->>'reason' where "inventoryId"=p_inventory and id=sid;
   insert into public.sp_events("inventoryId","spoolId","actorId",type,"from",detail) values(p_inventory,sid,actor,'retirada',old."locationId",p_command->>'reason');
  else
   fid:=coalesce((p_command->>'filamentId')::uuid,old."filamentId"); loc:=(p_command->>'locationId')::uuid;
   fmt:=(p_command->>'mounted')::boolean; qty:=p_command->>'amount';
   if fid=old."filamentId" and loc=old."locationId" and fmt=old.mounted and qty=old.amount then return null; end if;
   if fid<>old."filamentId" then
    insert into public.sp_events("inventoryId","spoolId","actorId",type,detail)
     values(p_inventory,sid,actor,'edición','Filamento: '||(select name from public.sp_filaments where "inventoryId"=p_inventory and id=old."filamentId")||' → '||(select name from public.sp_filaments where "inventoryId"=p_inventory and id=fid));
   end if;
   if loc<>old."locationId" then
    insert into public.sp_events("inventoryId","spoolId","actorId",type,"from","to") values(p_inventory,sid,actor,'traslado',old."locationId",loc);
   end if;
   if fmt<>old.mounted or qty<>old.amount then
    insert into public.sp_events("inventoryId","spoolId","actorId",type,detail) values(p_inventory,sid,actor,'edición',case when old.mounted then 'Montada' else 'Refill' end||' · '||old.amount||' → '||case when fmt then 'Montada' else 'Refill' end||' · '||qty);
   end if;
   update public.sp_spools set "filamentId"=fid,"locationId"=loc,mounted=fmt,amount=qty where "inventoryId"=p_inventory and id=sid;
  end if;
  update public.sp_spools set version=version+1 where "inventoryId"=p_inventory and id=sid;
 else raise exception 'Operación no permitida.';
 end if;
 return null;
end $$;
revoke all on function public.sp_apply_command(uuid,jsonb,jsonb) from public,anon,authenticated;

create function public.sp_command_sync(p_inventory uuid,p_command jsonb,p_expected jsonb default null,p_known jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 -- Same validated transaction, without building the legacy full snapshot.
 perform public.sp_apply_command(p_inventory,p_command,p_expected);
 return public.sp_sync(p_inventory,p_known);
end $$;
revoke all on function public.sp_command_sync(uuid,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.sp_command_sync(uuid,jsonb,jsonb,jsonb) to authenticated;
commit;
