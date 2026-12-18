# Android y NFC

Revisado: 17/12/2026. Entrega 1.2.0 / versionCode 9 generada y verificada el 17/12/2026, autorizada por el usuario. Código Android: `android/app/build.gradle`, `capacitor.config.ts` y `android/app/src/main/java/com/guillecantarero/spoolio/SpoolioNfcPlugin.java`.

## Identidad y compilación

Paquete conectado `com.guillecantarero.spoolio.connected`, con firma independiente de la antigua app local 0.2.1. Puede convivir con ella. Para actualizar Connect debe conservarse su certificado; no desinstalar para sortear errores de firma. La identidad Java/namespace no tiene por qué coincidir con applicationId.

La APK 1.2.0 generada está en `artifacts/Spoolio-1.2.0.apk` en el equipo que la generó y no viaja mediante pull. El teléfono rechazó actualizar la 1.1.2. El 18/12/2026 se verificaron ambas APK: sus certificados son distintos. La 1.1.2 aportada tiene SHA-256 `66eb05ea2a5815669ae0dc6aef2a1a5a66ebff57147fdcca5c53eb51364d0060`; la 1.2.0 tiene `8b9776cfadeab11780235d8b6a3ff69df1b47107f07c7add31b500f2bcbceb0b`. No se ha extraído el certificado de la aplicación instalada: se supone que corresponde a la APK aportada. No desinstalar ni borrar datos.

En el equipo de casa, donde posiblemente se generó 1.1.2, localizar la clave de firma original (habitualmente `%USERPROFILE%\.android\debug.keystore`) sin sustituirla ni compartirla por Git o chat. Verificar su certificado frente al SHA-256 de 1.1.2 antes de utilizarla; la APK no permite recuperar la clave privada. El usuario pide completar allí la actualización 1.2.0 con la firma correcta: conservar `versionCode 9`, verificar paquete, versión y certificado de la APK resultante, e intentar actualizar sin desinstalar. Registrar resultado y prueba física. Una versión posterior requiere nueva petición.

Cuando se autorice: Node 22+, JDK 21, SDK plataforma 36, herramientas Gradle/SDK y firma existente; preparar `.env.local` para el modo correcto. `scripts/android-debug.ps1` hace build web, sync y assembleDebug y copia a `artifacts/Spoolio-debug.apk`. Versionar juntos versión npm y Android, incrementar versionCode. Ver [VERSIONES](VERSIONES.md). Orientación vertical declarada en Android.

## Lectura y flujo actual

`SpoolioNfcPlugin.java` usa Reader Mode y `Tag.getId()`, sin leer memoria ni escribir/descifrar etiquetas. UID normalizado en mayúsculas sin separadores; no inferir material, marca o color de NFC. La lectura no autentica ni cambia ubicación.

- Botón central inicia lectura con app abierta. Salir cancela internamente; durante búsqueda no se muestran botones de cancelar. Reintento tras error, NFC apagado o timeout.
- UID conocido: refrescar datos y abrir ficha, activa o retirada. Recuperación/borrado no se ejecuta por escanear.
- UID desconocido: leer otra etiqueta o añadir unidad con la primera. Repetir UID se rechaza; si la segunda es conocida se abre esa ficha, sin asociación automática.
- Alta permite cero/una/varias etiquetas. Alta de catálogo se hace desde Catálogo, no desde selector de filamento de la bobina.
- Desde ficha activa añadir o quitar etiquetas. Quitar libera UID y registra edición. Retirar conserva UID; eliminación definitiva confirmada lo libera.
- No se implementa apertura automática al acercar etiqueta con la app cerrada.

Componentes: `src/nfc.ts`, `src/NfcRadar.tsx`, `src/NfcScanButton.tsx`; estado real en `src/deviceInfo.ts`/`src/DeviceSettings.tsx`; animación en `src/BenchyAnimation.tsx`. Benchy flota o queda encallado según estado NFC real. El navegador no lee NFC Android.

Excepción temporal de desarrollo: `?nfcPreview=1` habilita simulación explícita solo en desarrollo web local, sin Supabase ni lector nativo. No es lectura física ni está disponible en builds de producción. Revisar su retirada al aprobar el diseño; no añadir botones de simulación al flujo normal.

## Verificación física pendiente

Instalar APK autorizada conservando paquete/firma; iniciar sesión; comprobar alta con dos UID y sin UID, duplicados, ficha por ambas etiquetas, traslado explícito, retirada, estado apagado y reintento; cerrar/abrir para comprobar sesión/datos. Recuperación y borrado están incluidos en 1.2.0 y requieren la RPC aplicada.

NFC funcionó en el Pixel el 17/11/2026 en una versión anterior. Eso no valida las entregas posteriores. Las pruebas web sustituyen el puente y no prueban Java/radio NFC. Cualquier cambio en el plugin Java necesita compilación Android y prueba física, con autorización de APK. Resultados y timeout web de Benchy en [VALIDACION](VALIDACION.md).
