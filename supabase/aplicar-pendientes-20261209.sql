-- Spoolio: migraciones pendientes verificadas el 9/12/2026.
-- Ejecutar una sola vez en el SQL Editor del proyecto cuyo estado fue:
-- esquema_inicial=true y los demás indicadores de verificar-estado.sql=false.
-- Cada bloque conserva su propia transacción. No incluye esquema inicial, bootstrap ni reemplazo del catálogo.

-- ===== 202611190002_sync.sql =====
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


-- ===== 202612040001_work.sql =====
begin;
-- Additive migration. Does not alter inventory RPCs or existing catalogue data.
create function public.sp_work_valid(kind text, d jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare q numeric; v numeric;
begin
 if jsonb_typeof(d) is distinct from 'object'
 or jsonb_typeof(d->'quantity') is distinct from 'number'
 or jsonb_typeof(d->'notes') is distinct from 'string'
 or length(d->>'notes')>2000 then return false; end if;
 q:=(d->>'quantity')::numeric;
 if q<1 or q>100000 or q<>trunc(q) then return false; end if;
 if kind='order' then
  if jsonb_typeof(d->'title') is distinct from 'string' or length(trim(d->>'title'))=0 or length(d->>'title')>160
  or jsonb_typeof(d->'customer') is distinct from 'string' or length(trim(d->>'customer'))=0 or length(d->>'customer')>160
  or jsonb_typeof(d->'status') is distinct from 'string' or (d->>'status') not in ('Pendiente','En producción','Listo','Entregado','Cancelado')
  or jsonb_typeof(d->'unitPrice') is distinct from 'number' or jsonb_typeof(d->'cost') is distinct from 'number'
  or jsonb_typeof(d->'dueDate') is distinct from 'string' then return false; end if;
  v:=(d->>'unitPrice')::numeric; if v<0 or v>1000000000 then return false; end if;
  v:=(d->>'cost')::numeric; if v<0 or v>1000000000 then return false; end if;
  if d->>'dueDate'<>'' then
   if d->>'dueDate' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return false; end if;
   perform (d->>'dueDate')::date;
  end if;
  return true;
 elsif kind='shopping' then
  return jsonb_typeof(d->'label')='string' and length(trim(d->>'label'))>0 and length(d->>'label')<=160
    and jsonb_typeof(d->'purchased')='boolean';
 end if;
 return false;
exception when others then return false;
end $$;

create table public.sp_orders (
 "inventoryId" uuid not null references public.sp_inventories(id), id uuid not null,
 data jsonb not null check(public.sp_work_valid('order',data) is true),
 version integer not null check(version>0), "createdAt" timestamptz not null default now(),
 "updatedAt" timestamptz not null default now(), "updatedBy" uuid not null,
 primary key ("inventoryId",id),
 foreign key ("inventoryId","updatedBy") references public.sp_members("inventoryId",id)
);
create table public.sp_shopping (
 "inventoryId" uuid not null references public.sp_inventories(id), id uuid not null,
 data jsonb not null check(public.sp_work_valid('shopping',data) is true),
 version integer not null check(version>0), "createdAt" timestamptz not null default now(),
 "updatedAt" timestamptz not null default now(), "updatedBy" uuid not null,
 primary key ("inventoryId",id),
 foreign key ("inventoryId","updatedBy") references public.sp_members("inventoryId",id)
);
create table public.sp_work_events (
 "inventoryId" uuid not null references public.sp_inventories(id), id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('order','shopping')), "recordId" uuid not null,
 version integer not null check(version>0), data jsonb not null,
 "actorId" uuid not null, at timestamptz not null default now(),
 foreign key ("inventoryId","actorId") references public.sp_members("inventoryId",id),
 unique ("inventoryId",kind,"recordId",version)
);
create index sp_orders_updated on public.sp_orders("inventoryId","updatedAt");
create index sp_shopping_updated on public.sp_shopping("inventoryId","updatedAt");
do $$ declare t text; begin
 foreach t in array array['sp_orders','sp_shopping','sp_work_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy members_read on public.%I for select to authenticated using (public.sp_is_member("inventoryId"))',t);
 end loop;
end $$;

create function public.sp_work_read(p_inventory uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 return jsonb_build_object(
  'orders',(select coalesce(jsonb_agg(to_jsonb(o)-'inventoryId' order by "updatedAt" desc,id),'[]') from public.sp_orders o where "inventoryId"=p_inventory),
  'shopping',(select coalesce(jsonb_agg(to_jsonb(s)-'inventoryId' order by "updatedAt" desc,id),'[]') from public.sp_shopping s where "inventoryId"=p_inventory));
end $$;

create function public.sp_work_save(p_inventory uuid,p_command jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare kind text:=p_command->>'kind'; tbl text; record_id uuid; expected integer; current_version integer; payload jsonb:=p_command->'data';
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 if kind is null or kind not in ('order','shopping') or public.sp_work_valid(kind,payload) is not true then raise exception 'Datos de pedido o compra inválidos.' using errcode='22023'; end if;
 if jsonb_typeof(p_command->'version') is distinct from 'number' or (p_command->>'version') !~ '^[0-9]+$' then raise exception 'Versión inválida.' using errcode='22023'; end if;
 record_id:=(p_command->>'id')::uuid; expected:=(p_command->>'version')::integer;
 if record_id is null or expected<0 then raise exception 'Identificador o versión inválidos.' using errcode='22023'; end if;
 tbl:=case when kind='order' then 'sp_orders' else 'sp_shopping' end;
 -- Serialize creation and editing per inventory; stale clients never overwrite changes.
 perform 1 from public.sp_inventories where id=p_inventory for update;
 execute format('select version from public.%I where "inventoryId"=$1 and id=$2',tbl) into current_version using p_inventory,record_id;
 if coalesce(current_version,0)<>expected then raise exception 'Este registro ha cambiado. Cierra el formulario y vuelve a abrirlo.' using errcode='40001'; end if;
 if current_version is null then
  execute format('insert into public.%I ("inventoryId",id,data,version,"updatedBy") values ($1,$2,$3,1,$4)',tbl) using p_inventory,record_id,payload,auth.uid();
 else
  execute format('update public.%I set data=$3,version=version+1,"updatedAt"=now(),"updatedBy"=$4 where "inventoryId"=$1 and id=$2',tbl) using p_inventory,record_id,payload,auth.uid();
 end if;
 insert into public.sp_work_events("inventoryId",kind,"recordId",version,data,"actorId") values(p_inventory,kind,record_id,expected+1,payload,auth.uid());
 return public.sp_work_read(p_inventory);
end $$;
revoke all on function public.sp_work_valid(text,jsonb) from public,anon;
grant execute on function public.sp_work_valid(text,jsonb) to authenticated;
revoke all on function public.sp_work_read(uuid) from public,anon;
revoke all on function public.sp_work_save(uuid,jsonb) from public,anon;
grant execute on function public.sp_work_read(uuid) to authenticated;
grant execute on function public.sp_work_save(uuid,jsonb) to authenticated;
commit;


-- ===== 202612090001_unlink_nfc.sql =====
begin;
create function public.sp_unlink_nfc(p_inventory uuid,p_spool uuid,p_version integer,p_uid text,p_known jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare tag text:=upper(regexp_replace(p_uid,'[:\s-]','','g')); current_version integer;
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 perform 1 from public.sp_inventories where id=p_inventory for update;
 select version into current_version from public.sp_spools where "inventoryId"=p_inventory and id=p_spool and "retiredAt" is null;
 if current_version is null then raise exception 'No se encuentra la bobina activa.'; end if;
 if current_version<>p_version then raise exception 'La bobina ha cambiado. Recarga antes de editar.' using errcode='40001'; end if;
 delete from public.sp_nfc where "inventoryId"=p_inventory and "spoolId"=p_spool and uid=tag;
 if not found then raise exception 'Esta etiqueta ya no está asociada a la bobina.'; end if;
 update public.sp_spools set version=version+1 where "inventoryId"=p_inventory and id=p_spool;
 insert into public.sp_events("inventoryId","spoolId","actorId",type,detail) values(p_inventory,p_spool,auth.uid(),'edición','Etiqueta NFC retirada: '||tag);
 if p_known is null then return public.sp_snapshot(p_inventory); end if;
 return public.sp_sync(p_inventory,p_known);
end $$;
revoke all on function public.sp_unlink_nfc(uuid,uuid,integer,text,jsonb) from public,anon;
grant execute on function public.sp_unlink_nfc(uuid,uuid,integer,text,jsonb) to authenticated;
commit;


-- ===== 202612090002_filament_finishes.sql =====
begin;
alter table public.sp_filaments add column finishes text[] not null default '{}';
alter table public.sp_filaments add constraint sp_filaments_finishes_valid check (finishes <@ array['cf','gf','wood','marble','sparkle','galaxy','silk','metal','glow']::text[]);
alter table public.sp_filaments add column "finishColor" text;
alter table public.sp_filaments add constraint sp_filaments_finish_choice check (cardinality(finishes)<=1);
alter table public.sp_filaments add constraint sp_filaments_finish_color check ("finishColor" is null or "finishColor" ~ '^#[0-9A-F]{6}$');

create function public.sp_save_filament_finish(p_inventory uuid,p_filament jsonb,p_expected jsonb default null,p_known jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f jsonb:=p_filament; fid uuid; current_profile jsonb; shade jsonb; finish_list text[]; effect_color text; color_index integer:=0;
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 perform 1 from public.sp_inventories where id=p_inventory for update;
 fid:=(f->>'id')::uuid;
 select to_jsonb(profile_row)-'inventoryId'||jsonb_build_object('colors',(select coalesce(jsonb_agg(jsonb_build_object('hex',c.hex,'name',c.name) order by position),'[]') from public.sp_colors c where c."inventoryId"=p_inventory and c."filamentId"=fid)) into current_profile from public.sp_filaments profile_row where profile_row."inventoryId"=p_inventory and profile_row.id=fid;
 if current_profile is distinct from (p_expected - 'demoSet') then raise exception 'El filamento ha cambiado. Recarga antes de editar.' using errcode='40001'; end if;
 if jsonb_typeof(f->'colors') is distinct from 'array' or jsonb_array_length(f->'colors')<1 then raise exception 'Añade al menos un color.'; end if;
 if f->>'distribution'='unicolor' and jsonb_array_length(f->'colors')<>1 then raise exception 'Un perfil sólido necesita un color.'; end if;
 select coalesce(array_agg(value), '{}'::text[]) into finish_list from jsonb_array_elements_text(coalesce(f->'finishes','[]'::jsonb));
 if not finish_list <@ array['cf','gf','wood','marble','sparkle','galaxy','silk','metal','glow']::text[] then raise exception 'Acabado no válido.'; end if;
 if cardinality(finish_list) <> (select count(distinct value) from unnest(finish_list) value) then raise exception 'Acabado duplicado.'; end if;
 if cardinality(finish_list)>1 then raise exception 'Selecciona un solo acabado.'; end if;
 effect_color:=case when finish_list[1]='marble' then upper(coalesce(f->>'finishColor','#000000')) when finish_list[1]='sparkle' then upper(coalesce(f->>'finishColor','#C0C0C0')) else null end;
 insert into public.sp_filaments("inventoryId",id,brand,material,variant,name,"nameEn",distribution,translucent,sample,finishes,"finishColor")
 values(p_inventory,fid,trim(f->>'brand'),trim(f->>'material'),trim(coalesce(f->>'variant','')),trim(f->>'name'),trim(coalesce(f->>'nameEn','')),f->>'distribution',(f->>'translucent')::boolean,(f->>'sample')::boolean,finish_list,effect_color)
 on conflict ("inventoryId",id) do update set brand=excluded.brand,material=excluded.material,variant=excluded.variant,name=excluded.name,"nameEn"=excluded."nameEn",distribution=excluded.distribution,translucent=excluded.translucent,sample=excluded.sample,finishes=excluded.finishes,"finishColor"=excluded."finishColor";
 delete from public.sp_colors where "inventoryId"=p_inventory and "filamentId"=fid;
 for shade in select value from jsonb_array_elements(f->'colors') loop
  insert into public.sp_colors values(p_inventory,fid,color_index,upper(shade->>'hex'),trim(coalesce(shade->>'name','')));
  color_index:=color_index+1;
 end loop;
 update public.sp_filaments set translucent=(f->>'translucent')::boolean,finishes=finish_list,"finishColor"=effect_color
 where "inventoryId"=p_inventory and id<>fid and lower(trim(brand))=lower(trim(f->>'brand')) and lower(trim(material))=lower(trim(f->>'material')) and lower(trim(variant))=lower(trim(coalesce(f->>'variant','')));
 if p_known is null then return public.sp_snapshot(p_inventory); end if;
 return public.sp_sync(p_inventory,p_known);
end $$;
revoke all on function public.sp_save_filament_finish(uuid,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.sp_save_filament_finish(uuid,jsonb,jsonb,jsonb) to authenticated;
commit;
