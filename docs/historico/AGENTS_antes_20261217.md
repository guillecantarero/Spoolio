# Documento histórico — no usar como estado vigente

Copia de `AGENTS.md` anterior a la reorganización del 17/12/2026. Los enlaces relativos originales pueden no resolver desde esta carpeta. Consultar [el índice actual](../README.md).

# Instrucciones para trabajar en Spoolio

## Desarrollo web — 17/12/2026

- El usuario confirma recuperar bobinas retiradas y eliminarlas definitivamente con historial y NFC. Recuperar conserva ID, ubicación, cantidad, formato y etiquetas, registra una edición; eliminar solo admite retiradas, exige confirmación y conserva catálogo/muestra. RPC transaccional en `202612170001_retired_spools.sql`, pendiente de aplicar al Supabase real.
- Muestra bajo el ID de la ficha, de solo lectura, reutiliza SampleIcon del editor. Pedidos muestra total de pedidos en curso: Completado basta para excluir del cobro; no añadir estado de pago.
- Borrado automático a 30 días solo propuesto, sin autorización cerrada. Filtros avanzados aplazados hasta revisar atributos con el usuario. No generar APK.


## Entrega 1.1.2 — 10/12/2026

- Configuración usa colores neutros en ambos temas. La retirada por agotamiento de la última bobina activa ofrece añadir una unidad a la cesta o continuar sin añadir; la cesta muestra el número de bobinas activas. El carrito de cada filamento se vuelve naranja cuando tiene cantidad. Android declara orientación vertical.
- El usuario pidió generar la APK 1.1.2 y publicar la entrega en Git. `feature/ajustes-compra-portrait` se integra en `develop` y la entrega final se etiqueta `v1.1.2` en `main`. Android usa `versionCode 8`.


## Fix 1.1.1 — 09/12/2026

- El usuario pidió `*Marca` y demás títulos obligatorios con el asterisco rojo antes del texto en la misma línea; reducir los SVG de bobina de Inventario y Mis bobinas en cuadrícula y lista; generar APK 1.1.1 y publicar el cambio como `fix/*`.
- `versionCode 7` está versionado en `android/app/build.gradle` para sincronizar ambos PC. La migración de marcas de 1.1.0 sigue pendiente en Supabase mientras el usuario no confirme su ejecución.


## Entrega 1.1.0 — 09/12/2026

- El usuario pidió generar la APK 1.1.0 y subir el código a Git. En Configuración debe mostrarse solo la versión, sin el número de compilación. Android usa `versionCode 6` internamente para actualizar la APK 1.0.0.
- La espera artificial de cinco segundos al elegir perfil en la demo fue retirada a petición del usuario. Mantener la animación para la carga remota real. Validación local: 45 pruebas unitarias y 21 E2E correctas; APK regenerada con esta mejora.
- La migración `supabase/migrations/202612090003_brands.sql` sigue pendiente de ejecución manual en el Supabase real. Las migraciones anteriores ya fueron aplicadas; no repetirlas.

## Estado remoto confirmado — 09/12/2026

- El usuario ejecutó en el Supabase real `supabase/aplicar-pendientes-20261209.sql`. `supabase/verificar-estado.sql` devolvió los siete indicadores `true`; las RPC nuevas se ven desde la API y rechazan correctamente las llamadas sin sesión con `42501`.
- Las notas inferiores que describen `202611190002_sync.sql`, `202612040001_work.sql` y las migraciones de NFC/acabados como pendientes de aplicar son históricas. No volver a ejecutarlas. Quedan pendientes pruebas funcionales con cuentas reales y NFC físico; no generar APK sin petición expresa.
- La lista de compra usa `sp_shopping` por inventario. Todos los miembros pueden leer y modificar la misma lista; versión esperada evita sobrescrituras silenciosas. La interfaz actual permite añadir/restar desde el catálogo y actualizar cantidad o quitar desde el carrito. Pedidos y calculadora siguen en revisión. Preview remoto local: puerto 5200; preview demo: puerto 5199.
- Pedidos: formulario sin fecha prevista ni campo editable de coste de producción; total visible derivado de cantidad × precio por pieza. `cost` y `dueDate` siguen en el esquema por compatibilidad y para revisar la calculadora con los parámetros que aportará el usuario. Entregado se muestra como Completado en verde, estados en curso en amarillo, Cancelado en rojo.

## Ampliación autorizada — 04/12/2026

- El usuario autoriza primera versión de Pedidos/calculadora/historial, lista de compra, Configuración en cabeceras e indicador/filtro sin NFC. Sustituye las exclusiones históricas de compras y pedidos; no amplía a tiendas ni impresoras.
- Persistencia adicional con migración supabase/migrations/202612040001_work.sql. Mantener compatibilidad con los clientes anteriores. No asumir que está aplicada en remoto; instrucciones en docs/PEDIDOS_COMPRAS.md.

## Interfaz en revisión — 04/12/2026

- Autorizado preview web del nuevo flujo NFC y formularios en feature/formularios-flujo-nfc. Excepción temporal a la prohibición histórica de simulaciones: controles explícitos solo en desarrollo web local con ?nfcPreview=1; retirarlos al aprobar el diseño. No generar APK.

## Flujo vigente — 04/12/2026

- Publicar 1.0.0 en main con etiqueta v1.0.0. main conserva entregas finales; develop integra desarrollo; usar feature/*, fix/* y hotfix/* por tarea, nunca por PC. Seguir docs/VERSIONES.md.
- Las notas de preparación inferiores son históricas: la APK 1.0.0 ya existe localmente; su validación física sigue pendiente. No regenerar APK ni aplicar migraciones para publicar el código.


APK Spoolio 1.0.0 generada en artifacts/Spoolio-1.0.0.apk. Paquete com.guillecantarero.spoolio.connected, versionCode 5 y firma v2 verificados. Firma local en %USERPROFILE%\.android\debug.keystore. Pendiente de prueba física en el Pixel.

Spoolio 1.0.0 (compilación 5) usa com.guillecantarero.spoolio.connected para instalarse junto a la APK local 0.2.1. Por decisión del usuario tiene firma independiente e icono de bobina marfil/coral/carbón. La configuración de Supabase, JDK 21 y SDK 36 ya están disponibles en este PC. Conservar la nueva firma para futuras actualizaciones de Connect.

## Decisión vigente — preparación 1.0 (19/11/2026)

- El usuario autoriza optimizar carga, añadir ordenación al catálogo y preparar APK 1.0. Sustituye las prohibiciones de incrementar versión/generar APK de las notas históricas inferiores para esta entrega.
- Nota histórica de preparación, sustituida por el estado de entrega superior: fuente preparada como 1.0.0 / versionCode 5; en aquel momento no había APK 1.0 generada. En este equipo faltan `.env.local`, firma anterior, JDK 21 y SDK Android. No generar una firma distinta ni una APK demo por omisión. Las referencias inferiores a «este PC» describen el equipo anterior.
- Migración adicional `supabase/migrations/202611190002_sync.sql`: probada localmente, pendiente de aplicar al Supabase real. No repetir migración inicial, bootstrap ni SQL de reemplazo de catálogo. Mantener compatibles `sp_snapshot`/`sp_command` para clientes anteriores.
- Catálogo: ordenación persistente y tarjetas diferidas. Remoto: caché por proyecto/cuenta/inventario, revisiones por conjunto, historial por ficha. Los guardados siempre requieren confirmación del servidor; no añadir cola offline. No conservar la caché al cerrar sesión ni ante revocación de acceso.
- Consultar `docs/RENDIMIENTO_1_0.md` para mediciones, activación y límites reales.

- Antes de implementar o cambiar comportamiento, leer `docs/REQUISITOS.md`.
- Ese documento distingue requisitos confirmados, propuestas y cuestiones pendientes. No convertir una propuesta en un requisito confirmado sin acuerdo con el usuario.
- Las nuevas decisiones explícitas del usuario prevalecen sobre la documentación anterior. Actualizar el documento y su registro de cambios para mantenerlos alineados.
- Mantener identificadores estables de requisitos para poder referenciarlos durante el desarrollo.
- No interpretar ubicación como propiedad: las bobinas no tienen dueño ni responsable; tienen una ubicación actual.
- No confundir un perfil de filamento del catálogo con una unidad física del inventario.
- Implementar por recorridos funcionales pequeños y documentar cómo ejecutarlos y verificarlos.
- Distinguir pruebas ejecutadas de pruebas pendientes, especialmente las que requieren Android y un teléfono NFC físico.
- No incluir secretos ni claves privilegiadas en el repositorio o el cliente.
- No ampliar el alcance a funcionalidades futuras sin que el usuario lo solicite.

- Trabajar en la versión PC/web. No generar, actualizar ni sincronizar otra APK hasta que el usuario lo solicite explícitamente; agrupar primero los cambios de interfaz.


## Punto de continuidad — 19/11/2026

- El usuario autorizó explícitamente generar la APK actual 0.2.1 (versionCode 4), con el cambio de ubicación por pulsación corta/larga y sin aviso de guardado. Esta autorización corresponde a esta entrega; posteriores APK requieren una nueva petición.
- Benchy en perspectiva sin contorno, blanco/gris, flotación suave; estado encallado ligado al NFC real. No restituir botones de simulación. El puente NFC solo se simula en pruebas.
- El commit 315176e conserva la versión anterior de estantería. No restaurarla por defecto.
- El 19/11/2026 el usuario autoriza Supabase gratuito y confirma el esquema inicial, su cuenta y las de Juan/Óscar con sus accesos. Hay migración SQL, Auth y adaptador remoto implementados; salud remota comprobada, validación autenticada pendiente. La APK 0.2.1 sigue siendo local. No crear infraestructura NUC ahora.
- README contiene la ruta de continuación: Supabase provisional/PostgreSQL/Auth, migraciones, RLS de miembros y operaciones transaccionales. Confirmar si cambia a NUC antes de implementar.
- Antes de migrar, acordar importación de datos reales del móvil, exportarlos y evitar cargar los ejemplos como inventario real. No alterar UID, historial ni semántica de ubicación.
- `Repository.read` admite lectura asíncrona. `RemoteSession.tsx` gestiona Auth y carga; `supabaseRepository.ts` usa RPC transaccional y `main.tsx` refresca mientras no edita. `VITE_DATA_MODE=supabase` activa remoto; por defecto demo local, sin importación automática. Consultar docs/SUPABASE.md.
- `src/NfcRadar.tsx` controla el ciclo de lectura; `src/BenchyAnimation.tsx` dibuja la animación; `src/deviceInfo.ts` y `DeviceSettings.tsx` consultan estado/versión del plugin Android.
- Plugin: `android/app/src/main/java/com/guillecantarero/spoolio/SpoolioNfcPlugin.java`. Cambios de este archivo deben compilarse y probarse en APK; el navegador no valida Java ni radio NFC.
- Verificar con `npm test`, `npm run build` y `npm run test:e2e -- --workers=1 --timeout=60000`. El puerto de Playwright admite SPOOLIO_TEST_PORT. En Windows, pruebas con Edge instalado.
- Compilar Android con `scripts/android-debug.ps1`: build web, sync y assembleDebug. Requiere Node 22+, JDK21, SDK36. No versionar herramientas, APK, local.properties ni claves. Reutilizar firma debug para actualizar sin perder la instalación.
- En la demo local y la APK 0.2.1, los datos del móvil, navegador y otro PC son independientes. El modo Supabase comparte el inventario entre cuentas autorizadas; Git solo sincroniza código. La APK y la clave de firma deben transferirse aparte del código.
- NFC funcionó físicamente en una versión anterior; distinguir esa confirmación de la validación física de 0.2.1. Consultar docs/VALIDACION.md para resultados reales de esta entrega.

- Incluido en APK 0.2.1: ubicación en ficha con pulsación corta para desplegar botones de personas/Fablab y guardar al elegir; pulsación larga (600 ms) para mover al usuario conectado. Conserva historial, sin movimiento duplicado si ya está allí. Guardado sin aviso de éxito y apertura táctil corregida.

- Próxima versión (código web posterior a APK 0.2.1): Escanear no muestra Cancelar lectura ni otros botones mientras busca una etiqueta. Solo aparece Volver a intentar si la lectura falla (NFC apagado, error o tiempo agotado). Salir cancela internamente. La APK 0.2.1 no incluye este cambio; no generar otra hasta petición explícita.

- Monitor para otro mini PC en scripts/monitor: consulta sp_health sin leer datos personales ni escribir. Clave pública, nunca service_role. Tres horarios con retraso aleatorio. No garantiza evitar pausas ni incluye notificación externa.

- Conexión remota comprobada: sp_health OK; inventarios inaccesibles sin sesión. .env.local activa Supabase en este PC. Pendiente prueba autenticada del usuario y desactivar registros públicos (disable_signup=false en última consulta).


- Cambio de contraseña disponible en Configuración para cuentas remotas: actual + nueva + confirmación, mediante Auth updateUser con current_password. No requiere migración SQL. Pendiente de próxima APK y prueba con cuenta real.

- Catálogo inicial en `supabase/catalog/01-reemplazar-pruebas-catalogo.sql`: 270 perfiles verificados, 17 pendientes documentados. El usuario autorizó reemplazar los datos de prueba de aquel momento (catálogo/bobinas/NFC/historial), conservando cuentas y ubicaciones, y confirmó la carga remota el 19/11/2026. Esa autorización no cubre datos posteriores. No volver a ejecutar el reemplazo destructivo; futuras altas mediante SQL incremental. Fuentes, cobertura y validación en `supabase/catalog/README.md`.

- Continuidad desde casa: seguir docs/CONTINUAR_EN_CASA.md. El usuario pedirá la siguiente APK desde allí; la petición actual solo autoriza documentación, commit y push. No incrementar versión ni ejecutar android:sync/build ahora.
- `.env.local` contiene la configuración de este PC y no viaja por Git; recrearla en casa con URL y clave pública. La clave de firma debug existente también debe trasladarse de forma privada para actualizar el Pixel sin desinstalar.
- Cambios web pendientes de APK: Auth/sincronización, cambio de contraseña, avisos flotantes (5 s + cierre manual), material del catálogo más alto, selector de tema sol/luna junto al título de Configuración y reintento NFC solo tras fallo.
- Para E2E fijar VITE_DATA_MODE=local, SPOOLIO_TEST_PORT libre y CI=1 para no reutilizar un servidor remoto abierto. La prueba remote-session intercepta Supabase; no usa credenciales ni modifica la base real.
- Al preparar un equipo o después de un pull, instalar las dependencias con `npm.cmd ci` (en Windows) y verificar compilación y pruebas. Consultar el README para requisitos externos; no asumir que Git los instala.
- Al añadir o actualizar dependencias, versionar juntos `package.json` y `package-lock.json`. Documentar en README cualquier herramienta externa, versión o paso de preparación nuevo; mantener `.env.example` sin secretos si se incorporan variables de entorno. No duplicar la lista de paquetes en un requirements.txt.
