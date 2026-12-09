-- Consulta de solo lectura para el SQL Editor del proyecto Spoolio.
-- No muestra datos de usuarios, pedidos ni filamentos.
select
  to_regclass('public.sp_filaments') is not null as esquema_inicial,
  to_regprocedure('public.sp_sync(uuid,jsonb)') is not null as sincronizacion,
  to_regclass('public.sp_orders') is not null and to_regclass('public.sp_shopping') is not null as pedidos_y_compra,
  to_regprocedure('public.sp_unlink_nfc(uuid,uuid,integer,text,jsonb)') is not null as retirar_nfc,
  to_regprocedure('public.sp_save_filament_finish(uuid,jsonb,jsonb,jsonb)') is not null as acabados,
  exists(select 1 from information_schema.columns where table_schema='public' and table_name='sp_filaments' and column_name='finishes') as columna_acabados,
  exists(select 1 from information_schema.columns where table_schema='public' and table_name='sp_filaments' and column_name='finishColor') as columna_color_acabado;
