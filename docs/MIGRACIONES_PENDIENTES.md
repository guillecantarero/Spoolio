# Registro de migraciones y estado remoto

Revisado: 17/12/2026. Fuente única del estado de aplicación confirmado en el Supabase existente. No confundir esquema definido en Git con esquema desplegado. No se ha consultado el servidor durante esta reorganización documental.

## Migraciones versionadas

| Archivo en supabase/migrations | Estado remoto registrado | Fecha / evidencia | Dependencia |
| --- | --- | --- | --- |
| `202611190001_spoolio.sql` | Aplicada, confirmada | 19/11/2026: usuario confirmó esquema, cuentas y membresía; salud remota comprobada. | Supabase Auth. |
| `202611190002_sync.sql` | Aplicada, confirmada | 09/12/2026: bloque consolidado ejecutado por el usuario; siete indicadores true. | Esquema inicial. |
| `202612040001_work.sql` | Aplicada, confirmada | Misma confirmación del 09/12/2026. | Esquema inicial. |
| `202612090001_unlink_nfc.sql` | Aplicada, confirmada | Misma confirmación y RPC privada rechaza sesión ausente. | Inicial + sincronización. |
| `202612090002_filament_finishes.sql` | Aplicada, confirmada | Misma confirmación del 09/12/2026. | Inicial + sincronización. |
| `202612090003_brands.sql` | Aplicación no confirmada; tratar como pendiente de verificar | Última nota de entrega la deja pendiente. No hay confirmación posterior registrada. | Inicial; perfil Guillermo inequívoco para inicializar administrador. Seguir orden cronológico completo. |
| `202612170001_retired_spools.sql` | Aplicación no confirmada; tratar como pendiente de verificar | 17/12/2026: SQL entregado e instrucciones dadas; el usuario preguntó cómo ejecutarlo, pero aún no confirmó resultado. | Inicial + sincronización. |

Las dos últimas están implementadas/probadas localmente; eso no certifica el despliegue. Antes de ejecutar, comprobar que no se aplicaron desde otro PC. No repetir migraciones ya aplicadas.

## Comprobar sin modificar datos

El [verificador histórico](../supabase/verificar-estado.sql) comprueba siete objetos/indicadores del bloque aplicado el 09/12. Para las incorporaciones posteriores puede ejecutarse esta consulta de solo lectura en SQL Editor:

```sql
select
  to_regclass('public.sp_brands') is not null as tabla_marcas,
  to_regclass('public.sp_brand_managers') is not null as administradores_marcas,
  to_regprocedure('public.sp_brand_read(uuid)') is not null as lectura_marcas,
  to_regprocedure('public.sp_brand_add(uuid,text)') is not null as alta_marcas,
  exists (
    select 1 from pg_trigger
    where tgrelid = to_regclass('public.sp_filaments')
      and tgname = 'sp_filament_brand_check' and not tgisinternal
  ) as trigger_marcas,
  to_regprocedure('public.sp_retired_spool(uuid,uuid,integer,text,jsonb)') is not null
    as recuperar_eliminar_bobinas;
```

La existencia de objetos es una comprobación parcial: no verifica sus cuerpos, permisos ni el recorrido con cuentas reales. Si los resultados son parciales o contradicen el registro, inspeccionar antes de ejecutar; no repetir un archivo a ciegas. Registrar la evidencia nueva y las pruebas funcionales por separado.

## Otros SQL: no son migraciones nuevas

| Archivo | Uso / estado |
| --- | --- |
| `supabase/aplicar-pendientes-20261209.sql` | Consolidado histórico de sync/work/unlink/finishes, ya ejecutado. No ejecutar de nuevo ni después de aplicar sus archivos individuales. |
| `supabase/bootstrap.example.sql` | Ejemplo de membresía/ubicaciones para una instalación nueva. No recrear cuentas/miembros del inventario existente. |
| `supabase/catalog/01-reemplazar-pruebas-catalogo.sql` | Reemplazo destructivo autorizado solo para los datos de prueba de entonces; carga confirmada 19/11/2026. No repetir. |
| `supabase/catalog/02-previsualizar-acabados.sql` | Consulta para revisar asignaciones de acabados. |
| `supabase/catalog/02-asignar-acabados-existentes.sql` | Mantenimiento incremental de datos; probado localmente, aplicación remota no confirmada en este registro. Revisar previsualización antes de usarlo. |

## Aplicar y registrar

1. Revisar [BASE_DE_DATOS](BASE_DE_DATOS.md), dependencias y estado del proyecto correcto. No usar la clave pública para administrar el esquema.
2. Aplicar solo el archivo pendiente pertinente, una vez, mediante el canal administrativo autorizado. Cada migración está dentro de una transacción.
3. Registrar archivo exacto, fecha, entorno, quién confirmó o qué consulta se comprobó y resultado. No registrar credenciales ni datos personales de la consulta.
4. Separar «aplicada» de «validada funcionalmente»: probar con miembros autorizados, conflicto de versión y rechazo sin membresía según el cambio.
5. Actualizar esta tabla y ESTADO_ACTUAL; incluirlos con el código en el commit que se comparte entre equipos.

La función de bobinas retiradas no elimina nada al crearla: actúa solo ante recuperación/borrado explícito. No configura cron ni purga automática. Muestra en ficha y total de cobro no necesitan migración.
