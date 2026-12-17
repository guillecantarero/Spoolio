# Base de datos de Spoolio

Revisado: 17/12/2026 a partir de las 7 migraciones de `supabase/migrations/`. Este documento describe el esquema definido en el repositorio, **no certifica que todo esté aplicado en Supabase**. Aplicación real y evidencia: [MIGRACIONES_PENDIENTES](MIGRACIONES_PENDIENTES.md).

PostgreSQL en Supabase; tablas de aplicación en `public`, usuarios en `auth.users`. No hay tabla separada de propietarios ni de perfiles de usuario: `sp_members` vincula cuenta y nombre visible por inventario. Los tipos exactos, constraints y cuerpos de función están en los SQL enlazados; no mantener una segunda copia ejecutable del esquema en Markdown.

## Tablas y relaciones

Salvo donde se indica, las claves de negocio incluyen `inventoryId` (UUID). Las FK compuestas evitan relacionar entidades de distintos inventarios.

| Tabla | Campos y clave | Relaciones/reglas |
| --- | --- | --- |
| `sp_inventories` | `id` UUID PK, `name` text | Inventario compartido. |
| `sp_members` | PK (`inventoryId`,`id`), `name` text | Inventario y `auth.users.id`; nombre 1–80 caracteres. |
| `sp_places` | PK (`inventoryId`,`id`), `name`, `userId` nullable | Usuario opcional → miembro; único (`inventoryId`,`userId`). Fablab no requiere cuenta. |
| `sp_filaments` | PK (`inventoryId`,`id`); `brand`, `material`, `variant`, `name`, `nameEn`, `distribution`, `translucent`, `sample`, `finishes`, `finishColor` | Perfil de catálogo. Textos/valores validados; `finishes` text[] con máximo uno, `finishColor` HEX opcional. |
| `sp_colors` | PK (`inventoryId`,`filamentId`,`position`); `hex`, `name` | Perfil; posición ≥0; HEX mayúsculo. Borrar perfil elimina sus colores en cascada. |
| `sp_spools` | PK (`inventoryId`,`id`); `filamentId`, `locationId`, `mounted`, `amount`, `version`, `createdAt`, `retiredAt`, `retiredBy`, `reason` | Perfil, ubicación y miembro que retira; versión >0. Retirada: fecha/actor/motivo todos presentes o todos nulos. Sin propiedad ni peso. |
| `sp_nfc` | PK (`inventoryId`,`uid`); `spoolId` | UID hexadecimal normalizado, 1–32 bytes. Único en inventario, también para unidades retiradas. |
| `sp_events` | PK (`inventoryId`,`id`); `spoolId`, `actorId`, `at`, `type`, `from`, `to`, `detail` | Unidad, actor miembro y ubicaciones opcionales. Tipos alta/traslado/edición/retirada. Recuperar usa edición, no añade un enum nuevo. |
| `sp_health` | `id` PK fijo 1, `status` fijo `ok` | Lectura pública sin información de inventario. |
| `sp_revisions` | `inventoryId` PK; `catalog`, `inventory`, `people` bigint | Contadores de cambios; inventario con delete cascade. Sin lectura directa del cliente. |
| `sp_orders` | PK (`inventoryId`,`id`); `data` JSONB, `version`, `createdAt`, `updatedAt`, `updatedBy` | Miembro que guarda; payload validado con `sp_work_valid`. |
| `sp_shopping` | Mismas columnas/PK que pedidos | Payload de compra; no FK a catálogo aunque la UI usa su ID para compras de filamento. |
| `sp_work_events` | `id` UUID PK; `inventoryId`, `kind`, `recordId`, `version`, `data`, `actorId`, `at` | Miembro actor; único (`inventoryId`,`kind`,`recordId`,`version`). Copia auditada de cada guardado; recordId no tiene FK a pedido/compra. |
| `sp_brands` | PK (`inventoryId`,`name`) | Marca 1–100 caracteres sin espacios exteriores; índice único adicional sin distinguir mayúsculas. |
| `sp_brand_managers` | PK (`inventoryId`,`userId`) | FK al miembro administrador de marcas; sin lectura directa del cliente. |

`amount`: `≤100 %`, `<75 %`, `<50 %`, `<25 %` (aproximados). `reason`: `agotada` o `retirada manual`. `distribution`: `unicolor`, `gradiente`, `multicolor`. Acabados: `cf`, `gf`, `wood`, `marble`, `sparkle`, `galaxy`, `silk`, `metal`, `glow`.

### JSON de trabajo

- Pedido: `title`, `customer`, `quantity`, `unitPrice`, `cost`, `dueDate`, `status`, `notes`. Estados: Pendiente / En producción / Listo / Entregado / Cancelado; Entregado se muestra como Completado. No hay campo de pago. Total calculado, no columna almacenada.
- Compra: `label`, `quantity`, `notes`, `purchased`. Quitar de la lista marca `purchased=true`; no borra el registro ni su auditoría.
- Cantidad entera 1–100000; importes finitos/no negativos y ≤1e9, límites de texto y fecha validados. La forma exacta está en `src/work.ts` y `202612040001_work.sql`.

## Funciones y RPC

En esta tabla, `uuid` de inventario siempre delimita acceso. Las RPC de negocio obtienen el actor mediante `auth.uid()`; el actor enviado por la demo no autoriza escrituras remotas. Las funciones con `p_known` devuelven snapshot si es null y sincronización parcial cuando se aporta, excepto `sp_command_sync`, que siempre devuelve `sp_sync`.

| Función (argumentos, en orden) | Función y consumidor |
| --- | --- |
| `sp_is_member(uuid)` | Comprueba membresía; usada por RLS/RPC, ejecutable por authenticated. |
| `sp_snapshot(uuid)` | Lectura completa heredada con eventos; respaldo del repositorio. |
| `sp_command(uuid,jsonb,jsonb)` | Comandos heredados, perfil esperado opcional; conserva compatibilidad con clientes anteriores. |
| `sp_touch_revision()` | Función interna de trigger; incrementa el conjunto indicado. Sin ejecución directa de cliente. |
| `sp_sync(uuid,jsonb)` | Descubre inventario y devuelve conjuntos cambiados según revisiones. Requiere exactamente un inventario para la cuenta. |
| `sp_history(uuid,uuid)` | Eventos de una bobina, solicitados al abrir ficha. |
| `sp_apply_command(uuid,jsonb,jsonb)` | Implementación interna de comandos sin construir snapshot. Sin permiso directo para authenticated. |
| `sp_command_sync(uuid,jsonb,jsonb,jsonb)` | Ejecuta comando y devuelve sincronización en la misma transacción. |
| `sp_work_valid(text,jsonb)` | Validación de payload order/shopping; usada por CHECK/RPC; ejecutable por authenticated. No modifica datos. |
| `sp_work_read(uuid)` | Lee pedidos y compras del inventario. |
| `sp_work_save(uuid,jsonb)` | Guarda pedido/compra con versión esperada y evento de auditoría. |
| `sp_unlink_nfc(uuid,uuid,integer,text,jsonb)` | Desvincula UID de bobina activa, comprueba versión y registra edición. |
| `sp_save_filament_finish(uuid,jsonb,jsonb,jsonb)` | Guarda perfil/colores, compara perfil esperado y comparte acabado/color/translucidez por marca/material/variante. |
| `sp_brand_canonical(text)` | Normalización pura de marca. El SQL no revoca el permiso EXECUTE predeterminado de PUBLIC; no accede a datos. |
| `sp_brand_enforce()` | Función de trigger que valida y normaliza marca al escribir perfil. No es una RPC de negocio; el SQL no añade REVOKE explícito. |
| `sp_brand_read(uuid)` | Devuelve marcas y canManage para el actor. |
| `sp_brand_add(uuid,text)` | Alta de marca solo para miembro incluido en sp_brand_managers. |
| `sp_retired_spool(uuid,uuid,integer,text,jsonb)` | Acción `restoreSpool` o `deleteSpool`; solo retiradas, versión esperada, bloqueo por inventario. Recupera o borra eventos/NFC/unidad en una transacción. |

Las RPC de lectura/escritura de negocio usan `security definer` con `search_path=''`, comprueban membresía y limitan EXECUTE a authenticated. Las dos auxiliares de marcas sin revocación explícita están indicadas arriba; no asumir permisos más restrictivos que el SQL real.

`sp_command` y `sp_apply_command` cubren catálogo heredado, crear/actualizar/retirar unidad, asociar NFC y renombrar miembro/ubicación. Operaciones nuevas de acabados, desvinculación, marcas, pedidos y recuperación usan sus RPC específicas. No asumir que una nueva acción de TypeScript está disponible automáticamente en `sp_command`.

## Triggers definidos

Hay 8 triggers de aplicación si están aplicadas sincronización y marcas. El nombre `revision_changed` se repite en siete tablas distintas; son siete triggers, no uno global.

| Tabla | Trigger / momento | Efecto |
| --- | --- | --- |
| `sp_filaments` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('catalog')`. |
| `sp_colors` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('catalog')`. |
| `sp_spools` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('inventory')`. |
| `sp_nfc` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('inventory')`. |
| `sp_events` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('inventory')`. |
| `sp_members` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('people')`. |
| `sp_places` | `revision_changed`, AFTER INSERT/UPDATE/DELETE por fila | `sp_touch_revision('people')`. |
| `sp_filaments` | `sp_filament_brand_check`, BEFORE INSERT o UPDATE OF brand | `sp_brand_enforce()`: rechaza marca no registrada, guarda nombre canónico. |

Los eventos de negocio se insertan explícitamente en RPC, no mediante triggers de auditoría. Pedidos/compras no incrementan `sp_revisions`; usan su propio refresco. No hay trigger ni tarea programada de eliminación a los 30 días en estas migraciones. Los triggers internos de FK de PostgreSQL no se enumeran aquí.

## Índices y permisos

Índices explícitos además de los generados por PK/UNIQUE:

- `sp_events_by_spool`: (`inventoryId`,`spoolId`,at,id).
- `sp_orders_updated` / `sp_shopping_updated`: (`inventoryId`,`updatedAt`).
- `sp_brands_case_unique`: único (`inventoryId`,lower(name)).

RLS habilitada en las 15 tablas. Políticas de lectura:

- `member_read`: ocho tablas iniciales del inventario y `sp_brands`, usando `sp_is_member`.
- `members_read`: `sp_orders`, `sp_shopping`, `sp_work_events`.
- `health_read`: `sp_health`, para anon/authenticated.
- Sin política/lectura directa de cliente: `sp_revisions` y `sp_brand_managers`.

Authenticated tiene SELECT sobre tablas de negocio sujeto a RLS; no INSERT/UPDATE/DELETE directo. Las RPC serializan cambios mediante bloqueo de la fila de inventario y comprueban versión de unidad/registro o perfil original. No añadir claves service_role al cliente para sortear permisos.

La eliminación física de bobina borra primero eventos y asociaciones NFC para respetar FK. No hace cascade sobre el catálogo ni borra pedidos/compras. La retirada normal conserva esos datos.

## Fuentes y mantenimiento

1. [Esquema inicial](../supabase/migrations/202611190001_spoolio.sql).
2. [Sincronización](../supabase/migrations/202611190002_sync.sql).
3. [Pedidos y compras](../supabase/migrations/202612040001_work.sql).
4. [Desvincular NFC](../supabase/migrations/202612090001_unlink_nfc.sql).
5. [Acabados](../supabase/migrations/202612090002_filament_finishes.sql).
6. [Marcas](../supabase/migrations/202612090003_brands.sql).
7. [Bobinas retiradas](../supabase/migrations/202612170001_retired_spools.sql).

Toda modificación debe actualizar las secciones afectadas, añadir una migración cuando corresponda y actualizar [el registro remoto](MIGRACIONES_PENDIENTES.md). `supabase/verificar-estado.sql` es una comprobación parcial histórica de siete indicadores: no comprueba marcas ni la función de bobinas retiradas ni demuestra igualdad completa de definiciones.
