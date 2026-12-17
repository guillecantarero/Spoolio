# Catálogo e inventario

Revisado: 17/12/2026. Describe el código web actual. Reglas de negocio en [REQUISITOS](REQUISITOS.md); dependencias remotas en [BASE_DE_DATOS](BASE_DE_DATOS.md).

## Catálogo

Un perfil de filamento puede tener cero o muchas unidades. Campos: ID, marca, material, variante, nombre ES/EN, distribución (`unicolor`, `gradiente`, `multicolor` heredado), colores ordenados, translucidez, muestra, acabado opcional y color del acabado. Los colores tienen HEX y nombre heredado; el editor pide HEX, no nombres de componentes.

- Editor en `src/FilamentForm.tsx`; tarjeta en `src/CatalogCard.tsx`. Muestra se edita en el perfil y se muestra sin interacción en tarjetas y ficha de bobina.
- Acabado único: CF, GF, Madera, Mármol, Sparkle, Galaxy, Silk, Metal o Glow. Mármol/Sparkle permiten color; translucidez es independiente.
- Al guardar se comparten acabado, color del acabado y translucidez entre perfiles de igual marca/material/variante normalizados. La muestra y los colores propios no se comparten entre perfiles diferentes.
- No se puede borrar un perfil con unidades asociadas, incluidas retiradas. El borrado definitivo de una unidad sí elimina su referencia.
- Marcas compartidas: `useBrands` y RPC de marcas; solo el administrador configurado por UUID puede añadir. Activación pendiente de confirmación en remoto, no asumir que ya existe por estar implementada.
- El idioma cambia el nombre mostrado; búsqueda usa ambos nombres, marca/material/variante y colores sin distinguir acentos/mayúsculas.

## Unidades y ficha

Una bobina tiene ID estable, perfil, ubicación, formato (`mounted`: carrete/refill), cantidad aproximada, UID opcionales, versión/fecha de alta y datos opcionales de retirada. No tiene propietario ni responsable. Una nueva carga es una unidad nueva.

Mis bobinas muestra activas en la ubicación personal; Inventario todas las activas. Lista o cuadrícula de tres columnas, agrupación por perfil (dentro de cada ubicación al ordenar por ubicación) y barra de cantidad. Los contadores son contigo/total de activas sin aplicar filtros. El indicador NFC con X aparece solo si no hay ninguna etiqueta.

La ficha muestra ID y muestra hecha/pendiente del perfil. Acciones activas: ubicación, cantidad, editar y retirar. Pulsación corta en ubicación abre opciones y guarda al elegir; larga de 600 ms mueve a la ubicación personal. Elegir la ubicación actual no duplica movimientos. Los cambios de ubicación no muestran aviso de éxito; los errores sí se muestran. El historial conserva actor, fecha y cambios.

## Retirada, recuperación y eliminación

1. Retirar oculta de vistas activas y conserva UID/historial. Motivos: agotada u otra retirada manual.
2. Si se agota la última activa del perfil, ofrecer añadir una unidad a la cesta o retirar sin añadir. Compra y retirada son dos guardados; no afirmar que son una sola transacción.
3. Configuración → Unidades retiradas → ficha permite recuperar manteniendo ID, perfil, ubicación, formato, cantidad, etiquetas e historial; añade un evento de edición y limpia los datos de retirada actuales.
4. Eliminar solo admite retiradas, exige confirmación e informa que borra unidad/historial/asociaciones NFC. El perfil y su muestra permanecen. Los UID quedan libres. Control de versión impide borrar sobre un cambio concurrente.

`src/RetiredSpoolActions.tsx` gestiona confirmación; `domain.ts` la demo y `sp_retired_spool` el servidor. No hay eliminación automática a 30 días.

## Búsqueda, filtros y orden actuales

La búsqueda permanece visible. Solo hay dos controles de filtros/orden: embudo con contador de criterios activos que abre una ventana, y botón de orden cuyo icono refleja el criterio seleccionado. El desplegable se cierra al elegir, pulsar fuera o Escape.

| Área | Filtros combinables |
| --- | --- |
| Catálogo | Marca, material, variante (también sin variante), muestra hecha/pendiente. |
| Inventario | Los de catálogo más ubicación, con/sin NFC y montada/refill. |
| Mis bobinas | Como Inventario, manteniendo la ubicación personal sin selector ajeno. |

Cada campo elige un valor; todos se combinan entre sí y con la búsqueda. La ventana muestra el total de coincidencias, aplica cambios inmediatamente y permite limpiar. Cerrar conserva los filtros; cambiar de pestaña los reinicia. Orden/vista se conservan localmente. Un único botón alterna las vistas: cuatro cuadrados cuando se ve cuadrícula y líneas horizontales cuando se ve lista; la etiqueta accesible anuncia el cambio.

Nombre es el orden predeterminado. Nombre, marca y material mantienen juntas las unidades del mismo perfil. Ubicación agrupa primero las ubicaciones y después los perfiles dentro de cada ubicación. Menor cantidad y recientes conservan grupos completos según su unidad menos llena o más reciente. Catálogo permite nombre A–Z/Z–A, fabricante, material y variante; su preferencia es independiente.

Implementación compartida: `src/InventoryControls.tsx`, `src/inventoryFilters.ts`, `src/inventoryOrder.ts`, `src/catalogOrder.ts`; integración en `src/main.tsx`. Todo se aplica en cliente y no necesita migración SQL.

## Verificación

Pruebas: `src/domain.test.ts`, `src/retiredSpools.test.ts`, `src/nfc.test.ts`, `src/new-schema.test.ts`, `tests/retired-spools.spec.ts`, `tests/spool-editor.spec.ts`, `tests/stock-warning.spec.ts`. Resultados y límites en [VALIDACION](VALIDACION.md).

Recorrido de filtros: abrir Inventario → embudo → combinar material, variante, muestra, NFC, ubicación y formato → comprobar contador/resultados → limpiar. Probar orden Ubicación con perfiles repartidos entre personas; repetir filtros de perfil en Catálogo y NFC/formato en Mis bobinas. Pruebas automáticas: `src/inventoryFilters.test.ts`, `src/inventoryOrder.test.ts`, `tests/inventory-filters.spec.ts`, `tests/work.spec.ts`.
