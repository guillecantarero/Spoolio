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
