# Instrucciones para trabajar en Spoolio

## Lectura y documentación obligatorias

- Al comenzar o retomar trabajo, leer `docs/README.md`, `docs/ESTADO_ACTUAL.md`, `docs/REQUISITOS.md` y los documentos de las áreas afectadas. No depender del chat previo ni de notas de otro PC.
- Actualizar documentación junto con cada cambio de código, en el mismo commit: comportamiento vigente, archivos relevantes, migraciones, configuración y validación. Seguir la matriz de mantenimiento de `docs/README.md`.
- Cambios SQL: actualizar `docs/BASE_DE_DATOS.md` (tablas/campos/FK/índices/funciones/triggers/RLS) y `docs/MIGRACIONES_PENDIENTES.md` (estado remoto, dependencias, fecha y evidencia). Una migración versionada o probada localmente NO equivale a aplicada al servidor.
- Las nuevas decisiones explícitas del usuario prevalecen sobre documentación anterior. Actualizar REQUISITOS y su registro de cambios conservando IDs estables. No convertir propuestas en requisitos confirmados.
- Mantener ESTADO_ACTUAL breve y vigente; historia en CHANGELOG, resultados fechados en VALIDACION. Reescribir texto sustituido en lugar de acumular estados incompatibles. Los documentos de `docs/historico/` solo son contexto.
- Marcar lo desconocido como no confirmado. No afirmar despliegue, instalación, prueba física, commit o push sin evidencia. No guardar secretos ni datos personales de consultas.

## Reglas de negocio y alcance

- Las bobinas no tienen dueño ni responsable: tienen ubicación actual. Actor de un movimiento es distinto de ubicación.
- Un perfil de filamento del catálogo no es una unidad física. Una nueva carga es una nueva unidad.
- Retirar conserva historial/NFC. Recuperar una retirada conserva identidad y registra edición. Eliminar definitivamente requiere acción explícita sobre una retirada y confirmación; borra unidad/historial/asociaciones NFC, conserva catálogo/muestra.
- El borrado automático a 30 días es propuesta pendiente. Filtros avanzados pendientes de diseño conjunto. No ampliar alcance a funciones futuras.
- Pedidos: Completado basta para excluir del pendiente de cobro; Cancelado también se excluye. No añadir sistema de pagos independiente sin petición.
- Implementar recorridos pequeños y documentar ejecución/verificación.

## Entornos y seguridad

- Trabajar en PC/web. No generar, actualizar ni sincronizar APK sin nueva petición explícita; autorizaciones históricas solo cubren su entrega.
- Supabase provisional autorizado; no crear NUC ahora. RPC transaccionales y RLS de miembros; no sortear permisos con claves privilegiadas. No colas offline ni importar ejemplos al inventario real.
- No volver a ejecutar bootstrap, migraciones aplicadas ni reemplazo destructivo del catálogo. La autorización del 19/11/2026 para reemplazar pruebas no cubre datos posteriores. Consultar el registro de migraciones antes de actuar.
- `.env.local`, firmas, APK, herramientas y `android/local.properties` no van a Git. Usar clave pública para el cliente; nunca service_role/sb_secret ni contraseña SQL.
- Antes de importar datos reales del móvil, acordar exportación y mapeo preservando UID/historial/ubicación.

## Código y comprobaciones

- `Repository.read` puede ser asíncrono. RemoteSession controla Auth/carga; supabaseRepository serializa llamadas y main refresca evitando edición. Mantener compatibilidad con clientes anteriores.
- El plugin Java está en `android/app/src/main/java/com/guillecantarero/spoolio/SpoolioNfcPlugin.java`. Cambios requieren build Android autorizado y prueba física; navegador no valida Java/NFC.
- NFC usa UID, sin escribir/descifrar etiquetas. Mantener Benchy según estado real. Simulación solo en pruebas o preview explícito de desarrollo local autorizado (`?nfcPreview=1`), nunca presentar simulación como radio real ni habilitarla en producción.
- Después de pull/preparar equipo, `npm.cmd ci` en Windows. Versionar package.json/package-lock.json juntos al cambiar dependencias; requisitos externos y configuración en README/guía de equipos.
- Verificación normal: `npm test`, `npm run build`, `npm run test:e2e -- --workers=1 --timeout=60000`. E2E con VITE_DATA_MODE=local, CI=1, SPOOLIO_TEST_PORT libre y Edge; pruebas remotas interceptan Supabase sin credenciales reales.
- Registrar pruebas ejecutadas/fallidas/pendientes, especialmente remoto autenticado y Android físico. Ajuste de memoria para PGlite y resultados existentes en docs/CONTINUAR_EN_CASA.md y docs/VALIDACION.md.

## Git y continuidad

- `main` conserva entregas; `develop` integración; ramas feature/fix/hotfix por tarea, nunca por PC. Seguir docs/VERSIONES.md y conservar cambios locales ajenos.
- Código y documentación deben compartirse juntos en la misma rama. Un pull solo trae lo que se haya hecho commit y push; comunicar cualquier trabajo aún local.
- Antes de traspasar: actualizar estado, próximos pasos, migraciones y validación; informar rama y commit compartido cuando exista. No almacenar rutas temporales de un PC como requisito general.

Reorganizado el 17/12/2026 por petición del usuario. La continuidad anterior se conserva en `docs/historico/AGENTS_antes_20261217.md`; consultar el estado vigente por áreas, no repetir autorizaciones antiguas.
