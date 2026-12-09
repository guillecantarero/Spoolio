begin;

create table public.sp_brands (
  "inventoryId" uuid not null references public.sp_inventories(id),
  name text not null check (length(btrim(name)) between 1 and 100 and name = btrim(name)),
  primary key ("inventoryId", name)
);
create unique index sp_brands_case_unique on public.sp_brands ("inventoryId", lower(name));
alter table public.sp_brands enable row level security;
revoke all on public.sp_brands from anon, authenticated;
grant select on public.sp_brands to authenticated;
create policy member_read on public.sp_brands for select to authenticated using (public.sp_is_member("inventoryId"));

create table public.sp_brand_managers (
  "inventoryId" uuid not null,
  "userId" uuid not null,
  primary key ("inventoryId", "userId"),
  foreign key ("inventoryId", "userId") references public.sp_members("inventoryId", id)
);
alter table public.sp_brand_managers enable row level security;
revoke all on public.sp_brand_managers from anon, authenticated;

-- Guillermo is the existing owner profile. Store its UUID so later renames do not change permissions.
do $$ begin
  if not exists (select 1 from public.sp_members where lower(btrim(name)) = 'guillermo')
    or exists (select 1 from public.sp_members where lower(btrim(name)) = 'guillermo' group by "inventoryId" having count(*) > 1)
  then raise exception 'Revisar el perfil Guillermo antes de activar la administración de marcas'; end if;
end $$;
insert into public.sp_brand_managers ("inventoryId", "userId")
select "inventoryId", id from public.sp_members where lower(btrim(name)) = 'guillermo';

create function public.sp_brand_canonical(p_name text) returns text
language sql immutable set search_path = '' as $$
  select case lower(btrim(p_name))
    when 'bambu' then 'Bambu Lab'
    when 'bambu lab' then 'Bambu Lab'
    when 'winkle' then 'Winkle'
    when 'overture' then 'Overture'
    when 'sunlu' then 'SUNLU'
    when 'esun' then 'eSUN'
    when 'polymaker' then 'Polymaker'
    when 'anycubic' then 'Anycubic'
    when 'creality' then 'Creality'
    when 'elegoo' then 'ELEGOO'
    when 'jayo' then 'Jayo'
    else btrim(p_name)
  end;
$$;

-- Preserve every brand already used by a filament, collapsing only case variants.
insert into public.sp_brands ("inventoryId", name)
select "inventoryId", (array_agg(canonical order by canonical collate "C"))[1]
from (select "inventoryId", public.sp_brand_canonical(brand) as canonical from public.sp_filaments) names
group by "inventoryId", lower(canonical);

insert into public.sp_brands ("inventoryId", name)
select i.id, n.name from public.sp_inventories i
cross join (values ('Bambu Lab'), ('Winkle'), ('Overture'), ('SUNLU'), ('eSUN'),
  ('Polymaker'), ('Anycubic'), ('Creality'), ('ELEGOO'), ('Jayo')) n(name)
on conflict do nothing;

update public.sp_filaments f set brand = b.name
from public.sp_brands b
where b."inventoryId" = f."inventoryId"
  and lower(b.name) = lower(public.sp_brand_canonical(f.brand))
  and f.brand is distinct from b.name;

create function public.sp_brand_enforce() returns trigger
language plpgsql security definer set search_path = '' as $$
declare canonical text;
begin
  select b.name into canonical from public.sp_brands b
  where b."inventoryId" = new."inventoryId"
    and lower(b.name) = lower(public.sp_brand_canonical(new.brand));
  if canonical is null then raise exception 'La marca no está en la lista. Añádela desde Configuración.'; end if;
  new.brand := canonical;
  return new;
end;
$$;
create trigger sp_filament_brand_check before insert or update of brand on public.sp_filaments
for each row execute function public.sp_brand_enforce();

create function public.sp_brand_read(p_inventory uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sp_is_member(p_inventory) then raise exception 'Sin acceso al inventario'; end if;
  return jsonb_build_object(
    'brands', (select coalesce(jsonb_agg(name order by lower(name)), '[]'::jsonb) from public.sp_brands where "inventoryId" = p_inventory),
    'canManage', exists(select 1 from public.sp_brand_managers where "inventoryId" = p_inventory and "userId" = auth.uid())
  );
end;
$$;
revoke all on function public.sp_brand_read(uuid) from public, anon;
grant execute on function public.sp_brand_read(uuid) to authenticated;

create function public.sp_brand_add(p_inventory uuid, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare canonical text := public.sp_brand_canonical(p_name);
begin
  if not public.sp_is_member(p_inventory) or not exists (
    select 1 from public.sp_brand_managers where "inventoryId" = p_inventory and "userId" = auth.uid()
  ) then raise exception 'Solo el administrador de marcas puede añadir marcas'; end if;
  if canonical is null or length(canonical) not between 1 and 100 then raise exception 'La marca debe tener entre 1 y 100 caracteres'; end if;
  if exists (select 1 from public.sp_brands where "inventoryId" = p_inventory and lower(name) = lower(canonical))
    then raise exception 'La marca ya existe'; end if;
  insert into public.sp_brands ("inventoryId", name) values (p_inventory, canonical);
  return public.sp_brand_read(p_inventory);
end;
$$;
revoke all on function public.sp_brand_add(uuid, text) from public, anon;
grant execute on function public.sp_brand_add(uuid, text) to authenticated;

commit;
