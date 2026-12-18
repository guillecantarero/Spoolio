# Continuar desde cualquier equipo

Revisado: 17/12/2026. Esta guía sustituye las instrucciones específicas de PCs antiguos. El nombre del archivo se conserva para no romper referencias.

## Después de descargar o cambiar de rama

1. Leer [ESTADO_ACTUAL](ESTADO_ACTUAL.md), [REQUISITOS](REQUISITOS.md) y el área correspondiente del [índice](README.md).
2. Comprobar `git status --short --branch`, remoto y rama. No sobrescribir modificaciones locales. Seguir [VERSIONES](VERSIONES.md): main para entregas, develop para integración y feature/fix para tareas.
3. Actualizar con `git pull --ff-only` en la rama correcta. Solo llegarán cambios que otro equipo haya hecho commit y push; un pull de main no trae una feature sin integrar.
4. Tener Node 22+ y npm; ejecutar `npm.cmd ci` en Windows (`npm ci` en otros sistemas). package-lock fija dependencias. Git no instala herramientas.
5. Recrear `.env.local` desde `.env.example` si hace falta. Elegir demo/remoto explícitamente; la configuración privada no viaja por Git.

## Preview web demo

```powershell
$env:VITE_DATA_MODE='local'
npm.cmd run dev -- --port 5219 --strictPort
```

Abrir http://127.0.0.1:5219. El puerto es un ejemplo: usar otro libre si está ocupado. No asumir que un servidor iniciado en otra sesión siga activo. La demo conserva datos por origen del navegador; otro puerto equivale a otro almacén local.

## Preview conectado

Configurar `.env.local` con modo supabase, URL y clave pública. Si la consola conserva `VITE_DATA_MODE=local`, quitar ese override antes de arrancar:

```powershell
Remove-Item Env:VITE_DATA_MODE -ErrorAction SilentlyContinue
npm.cmd run dev -- --port 5200 --strictPort
```

Iniciar sesión con cuenta autorizada. No dar por aplicadas las migraciones porque estén descargadas; revisar [registro remoto](MIGRACIONES_PENDIENTES.md). No copiar credenciales por chat ni guardarlas en commits.

## Pruebas

```powershell
npm.cmd test
npm.cmd run build
$env:VITE_DATA_MODE='local'
$env:SPOOLIO_TEST_PORT='5217'
$env:CI='1'
npm.cmd run test:e2e -- --workers=1 --timeout=60000
```

E2E usa Edge instalado, puerto libre y servidor demo nuevo; las pruebas remotas interceptan la API y no usan cuentas reales. Build web no valida Java ni radio NFC.

Si PGlite falla en este entorno Windows con `Fatal process out of memory: Zone`, la batería del 17/12 pasó usando Node 22 temporal y compilación WebAssembly básica en los workers:

```powershell
npm.cmd exec --yes --package=node@22 -- node node_modules/vitest/vitest.mjs run src --maxWorkers=1 --execArgv=--liftoff-only --execArgv=--no-wasm-tier-up --reporter=verbose
```

La primera vez descarga Node en caché npm, sin cambiar el Node del sistema ni dependencias del proyecto. Registrar fallos/resultados reales; no ocultar el timeout pendiente de Benchy.

## Antes de cambiar de PC o de agente

Para continuar la actualización 1.2.0 rechazada por Android, consultar primero [Android y NFC](ANDROID_NFC.md): la APK 1.2.0 generada y la 1.1.2 aportada tienen firmas distintas. Recuperar y verificar la clave original en casa; no desinstalar ni borrar datos. La APK y la clave no viajan por Git. Trabajar en `feature/recuperar-bobinas-cobros`; comprobar el estado remoto y seguir el flujo de PR a develop y main antes de atribuir una entrega o etiqueta.

- Actualizar los documentos de las áreas cambiadas, ESTADO_ACTUAL, decisiones y VALIDACION. Si hubo SQL, registrar aplicación real por separado.
- Revisar diff y estado; publicar código y documentación juntos en la rama de tarea cuando corresponda al trabajo autorizado. Informar rama, último commit compartido y pendientes; no afirmar «sincronizado» sin comprobarlo.
- En el otro PC descargar esa misma rama y volver a revisar este índice. No trabajar simultáneamente sobre la misma rama sin coordinarlo.
- `.env.local`, datos demo, herramientas, `android/local.properties`, APK y firma debug no se incluyen en Git. Transferir la firma existente de Connect y la APK aparte por un medio privado si se necesitan.
- Para Android seguir [ANDROID_NFC](ANDROID_NFC.md). Solo compilar/sincronizar ante petición explícita; un pull o cambio web no lo autoriza.
