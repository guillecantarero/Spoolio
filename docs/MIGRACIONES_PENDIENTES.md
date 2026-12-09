# Integración de los cambios en Supabase

**Aplicado el 9/12/2026.** El usuario ejecutó el archivo consolidado y volvió a consultar el estado: los siete indicadores son `true`. Una verificación adicional desde la API pública encontró las cuatro RPC nuevas; todas respondieron `42501` sin sesión, como corresponde a funciones privadas. Este documento conserva el orden histórico de aplicación. No ejecutar de nuevo los SQL. Quedan pendientes las pruebas funcionales con cuentas autenticadas y NFC físico.

La aplicación local ya usa los nuevos campos. La configuración de este equipo contiene la URL y la clave pública de Supabase, suficientes para comprobar la salud del servicio, pero no para ejecutar cambios de esquema. El 9/12/2026, el usuario ejecutó [verificar-estado.sql](../supabase/verificar-estado.sql) en el SQL Editor del proyecto correcto: `esquema_inicial=true` y los otros seis indicadores `false`.

Para ese estado exacto se ha preparado [aplicar-pendientes-20261209.sql](../supabase/aplicar-pendientes-20261209.sql), que concatena las cuatro migraciones del apartado siguiente en orden. Se probó el archivo completo en PostgreSQL local. Puede ejecutarse como un único bloque en el SQL Editor. Si se aplica alguna migración por separado antes, no ejecutar después el archivo completo: consultar de nuevo el estado y aplicar solo las pendientes.

## Orden de aplicación

Cada archivo se ejecuta una sola vez en el SQL Editor, únicamente si su indicador en la consulta de estado es `false`:

1. `supabase/migrations/202611190002_sync.sql` → `sincronizacion`. Añade revisiones y sincronización; conserva las RPC antiguas.
2. `supabase/migrations/202612040001_work.sql` → `pedidos_y_compra`. Añade las tablas y RPC de pedidos, calculadora asociada al pedido y lista de compra. Estos módulos siguen en desarrollo; el esquema es aditivo.
3. `supabase/migrations/202612090001_unlink_nfc.sql` → `retirar_nfc`. Permite desasociar UID con versión esperada e historial.
4. `supabase/migrations/202612090002_filament_finishes.sql` → `acabados`, `columna_acabados` y `columna_color_acabado`. Guarda un acabado y el color de Mármol/Sparkle; comparte acabado, color y translucidez entre perfiles de la misma marca, material y variante.

El esquema inicial y la carga original del catálogo ya existen. No volver a ejecutar `202611190001_spoolio.sql`, el bootstrap ni el reemplazo del catálogo. Ninguno de los cuatro archivos pendientes borra bobinas, perfiles, pedidos o historial.

## Verificación posterior

Ejecutar otra vez `supabase/verificar-estado.sql`: todos los indicadores deben ser `true`. En la app conectada, comprobar con una cuenta autorizada: guardar un filamento Mármol con color propio y verlo en otro color de la misma familia; retirar una etiqueta NFC y volver a escanearla; crear un elemento de compra y un pedido. Las escrituras de pedidos y compras esperan confirmación del servidor. La APK no se genera en este paso.
