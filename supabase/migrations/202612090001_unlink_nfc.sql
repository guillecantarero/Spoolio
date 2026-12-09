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
