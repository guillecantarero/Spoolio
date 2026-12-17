# Documento histórico — no usar como estado vigente

Copia de `docs/PEDIDOS_COMPRAS.md` anterior a la reorganización del 17/12/2026. Los enlaces relativos originales pueden no resolver desde esta carpeta. Consultar [el índice actual](../README.md).

# Pedidos, calculadora y compra — preview

## Lista de compra compartida — estado funcional

La lista de compra vive en `sp_shopping`, vinculada al inventario compartido. Cualquier miembro autenticado del inventario puede leerla y modificarla mediante `sp_work_read` y `sp_work_save`; el servidor comprueba la versión y registra actor y fecha. El botón del carrito de cada filamento añade una unidad o la resta; el carrito de la cabecera muestra cuántos filamentos siguen pendientes. Dentro de la lista se puede cambiar la cantidad, quitar un filamento y pulsar **Actualizar** para ver cambios de otros usuarios. Mientras está abierta, la lista también se refresca al recuperar foco y cada 15 segundos. Si dos personas cambian el mismo registro a la vez, se rechaza la edición antigua y se carga el dato vigente.

El registro conserva su nombre aunque se borre el perfil del catálogo; en ese caso se muestra una espiral neutra para poder modificar la cantidad o quitarlo. Al quitar el último ejemplar se marca como comprado internamente, de modo que se puede volver a añadir desde el catálogo sin duplicar registros. La interfaz actual muestra solo los filamentos pendientes, su cantidad y la opción de quitarlos. Pedidos y la calculadora siguen sujetos a cambios.

Pedidos: el formulario ya no pide fecha prevista ni coste de producción. Muestra el total del pedido calculado en directo como cantidad × precio por pieza. `cost` y `dueDate` permanecen en el JSON del esquema existente para compatibilidad con pedidos anteriores y con la futura calculadora; el formulario actual no los modifica. Entregado se presenta como Completado en verde; los estados en curso se muestran en amarillo. La calculadora se revisará cuando el usuario aporte los parámetros de trabajo.

## Probar en web

Con `VITE_DATA_MODE=local`, abrir el preview en http://127.0.0.1:5199/.

1. Entrar en un perfil, ir a Pedidos y abrir Calculadora. Introducir los consumos del lote completo y las tarifas propias. El coste por pieza divide el total entre la cantidad.
2. Crear pedido con este coste, rellenar descripción, destinatario y precio por pieza, y guardar. También se puede crear directamente con el botón +.
3. Abrir la tarjeta para editar datos/estado. Entregado y Cancelado pasan al Historial; los demás permanecen En curso. Recargar y cambiar de perfil para comprobar conservación local compartida.
4. Catálogo → `+` del carrito en una tarjeta. Abrir la lista desde la cabecera, modificar cantidad o quitar el filamento, y volver a añadirlo desde su tarjeta. Cambiar de perfil para comprobar que la lista local se comparte en el mismo navegador.
5. Mis bobinas/Inventario: filtro NFC (todas, con, sin). La X roja solo aparece cuando no hay ningún UID. Configuración se abre desde el engranaje de cabecera; no aparece en Escanear.

El origen del navegador separa los datos. Pedidos/compras locales se guardan en `spoolio.demo.work.v1`, sin migrar ni borrar `spoolio.demo.v1`. La exportación JSON local incorpora `work`; aún no existe importador. La calculadora no guarda tarifas y no descuenta filamento del inventario. No hay facturación, impuestos automáticos, pagos, archivos 3D ni integración con tiendas.

## Activar en Supabase

La migración `supabase/migrations/202612040001_work.sql` quedó aplicada al servidor real el 9/12/2026 como parte de `supabase/aplicar-pendientes-20261209.sql`. El estado del esquema se verificó; las pruebas funcionales con cuentas reales siguen pendientes. No volver a ejecutarla.

Aplicar **una sola vez** ese archivo en el SQL Editor del proyecto correcto, con una cuenta administradora. No ejecutar de nuevo esquema inicial, bootstrap ni SQL de reemplazo de catálogo. Los permisos administrativos necesarios no son la clave pública de la aplicación.

Se añaden `sp_orders`, `sp_shopping` y `sp_work_events`, con membresía por inventario, RLS y escrituras únicamente mediante `sp_work_save`. Cliente y servidor validan datos; versión esperada evita sobrescrituras; timestamps y actor proceden del servidor. Cada guardado añade un evento de auditoría en la misma transacción. No hay borrado de pedidos ni eventos en el cliente.

`sp_work_read` lee ambos conjuntos. Solo se consulta al abrir pedidos/lista de compra, al recuperar foco y cada 15 segundos mientras están abiertos. No se incluyen clientes/notas de pedidos en la caché persistente del inventario. Una operación fallida conserva el formulario y no se presenta como guardada. Si falta la migración, se muestra el error de activación y no se guardan datos remotos en la demo como alternativa.

Después de aplicar, comprobar con dos cuentas reales: crear/editar pedido, finalizarlo y ver su historial; añadir/marcar compra; editar simultáneamente y comprobar rechazo de la versión antigua; confirmar que una cuenta sin membresía no puede leer ni escribir. Estas pruebas remotas y la validación Android quedan pendientes.
