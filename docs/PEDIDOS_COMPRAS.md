# Pedidos, calculadora y compra

Revisado: 17/12/2026. Implementación: `src/work.ts`, `src/Orders.tsx`, `src/ShoppingList.tsx`, `src/useWork.ts`. Esquema de trabajo confirmado aplicado el 09/12/2026; pruebas funcionales remotas pendientes de registrar.

## Pedidos y pendiente de cobro

Descripción, destinatario, cantidad, precio por pieza, notas y estado. Total = cantidad × precio por pieza. `cost` y `dueDate` permanecen en el JSON por compatibilidad; el formulario no ofrece editarlos. Crear desde calculadora incorpora coste del lote.

- Pendiente / En producción / Listo: En curso, tono amarillo.
- Entregado se muestra como Completado, verde; Cancelado, rojo. Ambos aparecen en Historial y admiten edición.
- El resumen superior «Pendiente de cobro» suma todos los pedidos en curso, redondeando cada importe a céntimos. No depende de búsqueda ni de la pestaña interna.
- Por decisión del usuario, Completado basta para excluirlo del pendiente. No hay marca Cobrado, anticipos ni pagos parciales.
- No existe borrado destructivo de pedidos desde la interfaz.

## Calculadora

Entradas del lote: gramos y €/kg; horas, vatios y €/kWh; tarifa de máquina; horas/tarifa manual; extras; cantidad de piezas. Desglosa material, electricidad, máquina, mano de obra y extras, y divide por cantidad para coste unitario. Tarifas manuales; no inventa costes de mercado ni añade impuestos/margen.

Las entradas de calculadora no se guardan; al crear pedido se transfiere cantidad y coste redondeado. No descuenta automáticamente filamento ni crea movimientos.

## Lista de compra

Carrito de la tarjeta añade/resta; naranja cuando tiene cantidad. Carrito de cabecera muestra número de filamentos pendientes, no suma de unidades. Lista compartida con cantidad, nombre guardado y número de bobinas activas; permite editar cantidad, quitar y actualizar.

La UI usa ID del filamento como ID de compra, pero la base no impone FK al catálogo. Si el perfil desaparece se conserva el nombre y se muestra icono neutro. Quitar el último ejemplar marca `purchased=true` internamente; no demuestra que se haya comprado físicamente. Se puede volver a añadir sin duplicar registros. Interfaz de comprados, artículos libres y notas de compra todavía fuera del recorrido actual.

Al agotar la última bobina activa, RetireForm permite añadir una unidad a la lista antes de retirar. Son operaciones separadas; un fallo no debe presentarse como retirada guardada.

## Persistencia y refresco

`sp_orders`, `sp_shopping`, `sp_work_events`; RPC `sp_work_read` y `sp_work_save`. RLS por miembros; guardado con versión esperada, actor/fecha de servidor y auditoría transaccional. Conflicto recarga datos conservando el borrador para revisión. No sobrescritura silenciosa ni caída a demo.

`useWork` consulta al montarse, cada 15 s mientras documento visible y al recuperar foco/storage, evitando solaparse con guardados. App mantiene una instancia de compras; Orders monta otra para su pantalla. No participan en revisiones de inventario ni caché persistente remota.

Demo: `spoolio.demo.work.v1`, compartido solo entre perfiles del mismo origen/dispositivo. Exportación JSON incluye work; no hay importador. No hay facturación, archivos 3D ni integración de tienda.

## Verificación

Arrancar demo según [preparación de equipos](CONTINUAR_EN_CASA.md). Crear un pedido, completar/cancelar y comprobar total e historial; buscar un cliente y verificar que no cambia el total global. En catálogo añadir/restar, editar cantidad, quitar, recargar y comprobar persistencia. Para remoto, repetir con dos cuentas y edición concurrente en datos de prueba autorizados.

Pruebas: `src/work.test.ts`, `src/work-schema.test.ts`, `src/retiredSpools.test.ts`, `tests/work.spec.ts`, `tests/retired-spools.spec.ts`, `tests/stock-warning.spec.ts`. Resultados en [VALIDACION](VALIDACION.md).
