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
