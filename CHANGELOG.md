# Historial de versiones

## 1.2.0 — 2026-12-17

- Filtros combinables, ordenación compacta y agrupación por ubicación.
- Botón único para alternar cuadrícula/lista con iconos SVG.

- Documentación actual por áreas con índice, esquema SQL completo, arquitectura, estado de despliegue y reglas de actualización para agentes/equipos. Notas antiguas conservadas como histórico.

- Recuperar unidades retiradas conservando ID, ubicación, cantidad, NFC e historial.
- Eliminación definitiva con confirmación: borra unidad/historial y libera NFC, conservando el catálogo.
- Muestra de solo lectura debajo del ID de bobina, con el icono del editor de filamentos.
- Total pendiente de cobro arriba de Pedidos; excluye completados/cancelados, independiente de la búsqueda.
- Migración aditiva de bobinas retiradas pendiente de confirmación de aplicación remota. Android `versionCode 9`.


## 1.1.2 — 2026-12-10

- Configuración usa los colores neutros de cada tema.
- Aviso al agotar la última bobina, con opción de añadirla a la compra.
- La cesta muestra las bobinas activas y las tarjetas indican visualmente cuándo un filamento está añadido.
- La actividad Android queda fijada en vertical.
- Android `versionCode 8`; compatible como actualización de la APK 1.1.1.


## 1.1.1 — 2026-12-09

- Los campos obligatorios muestran el asterisco rojo antes del título, en la misma línea.
- Las bobinas de Inventario y Mis bobinas respetan el ancho de las tarjetas en cuadrícula y lista.
- Android `versionCode 7`; compatible como actualización de la APK 1.1.0.


## 1.1.0 — 2026-12-09

- Eliminada la espera artificial de cinco segundos al elegir perfil en la vista previa; la animación se mantiene durante la carga remota real.
- Formularios de bobinas y filamentos reorganizados; acabados visuales compartidos por marca, material y variante.
- Retirada de etiquetas NFC, mejoras de escaneo y animación de carga.
- Lista de la compra compartida y gestión básica de pedidos.
- Marcas seleccionables de una lista común; solo Guillermo puede añadir marcas desde Configuración.
- Android `versionCode 6`. La migración de marcas `202612090003_brands.sql` requiere aplicación manual en Supabase antes de usar esa función en la app conectada.


## 1.0.0 — 2026-12-04

- Integración de cuentas y repositorio remoto Supabase.
- Ordenación del catálogo, carga progresiva de tarjetas y caché de lectura por cuenta e inventario.
- Sincronización por revisiones e historial solicitado al abrir una ficha, con compatibilidad con las RPC anteriores.
- Identidad Android independiente `com.guillecantarero.spoolio.connected`, versión 1.0.0 y versionCode 5, con icono propio.
- Organización del repositorio en `main`, `develop` y ramas por tarea; etiqueta de entrega `v1.0.0`.

Pendiente según los registros del proyecto: prueba física de esta APK en Pixel, recorrido autenticado real entre dispositivos y confirmación de aplicación de la migración `202611190002_sync.sql`. La publicación no ejecuta migraciones ni reemplaza datos remotos. APK y firma conservadas fuera de Git.

Validación de publicación: build correcto, 38 pruebas unitarias y 16 E2E correctas. Pendientes de mantenimiento: avisos de npm audit en dependencias de desarrollo de Capacitor (cross-spawn crítico y tar alto), detallados en docs/VALIDACION.md.

### Filtros y orden web — 17/12/2026

- Ventana de filtros combinables para catálogo y bobinas, con limpieza y total de coincidencias.
- Botón de embudo y desplegable compacto de orden con iconos según criterio.
- Orden por ubicación reúne primero cada ubicación y agrupa perfiles dentro de ella. Sin migración SQL ni nueva APK.
