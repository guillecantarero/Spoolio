begin;
-- No automatic deletion. Each operation requires an explicit user action.
create function public.sp_retired_spool(p_inventory uuid,p_spool uuid,p_version integer,p_action text,p_known jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare current_spool public.sp_spools%rowtype;
begin
 if not public.sp_is_member(p_inventory) then raise exception 'No tienes acceso a este inventario.' using errcode='42501'; end if;
 if p_action is null or p_action not in ('restoreSpool','deleteSpool') then raise exception 'Acción inválida.' using errcode='22023'; end if;
 perform 1 from public.sp_inventories where id=p_inventory for update;
 select * into current_spool from public.sp_spools where "inventoryId"=p_inventory and id=p_spool;
 if not found then raise exception 'No se encuentra la bobina.'; end if;
 if p_version is null or current_spool.version<>p_version then raise exception 'La bobina ha cambiado. Recarga antes de editar.' using errcode='40001'; end if;
 if current_spool."retiredAt" is null then raise exception 'Solo se pueden recuperar o eliminar bobinas retiradas.'; end if;
 if p_action='restoreSpool' then
  update public.sp_spools set "retiredAt"=null,"retiredBy"=null,reason=null,version=version+1 where "inventoryId"=p_inventory and id=p_spool;
  insert into public.sp_events("inventoryId","spoolId","actorId",type,detail) values(p_inventory,p_spool,auth.uid(),'edición','Bobina recuperada y puesta en servicio.');
 else
  delete from public.sp_events where "inventoryId"=p_inventory and "spoolId"=p_spool;
  delete from public.sp_nfc where "inventoryId"=p_inventory and "spoolId"=p_spool;
  delete from public.sp_spools where "inventoryId"=p_inventory and id=p_spool;
 end if;
 if p_known is null then return public.sp_snapshot(p_inventory); end if;
 return public.sp_sync(p_inventory,p_known);
end $$;
revoke all on function public.sp_retired_spool(uuid,uuid,integer,text,jsonb) from public,anon;
grant execute on function public.sp_retired_spool(uuid,uuid,integer,text,jsonb) to authenticated;
commit;
