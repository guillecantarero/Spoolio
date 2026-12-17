# Rendimiento y preparación 1.0

Referencia de una etapa anterior. Para implementación y despliegue vigentes consultar [el índice actual](README.md) y [ESTADO_ACTUAL](ESTADO_ACTUAL.md). Los resultados históricos no validan por sí solos cambios posteriores.

APK Spoolio 1.0.0 generada en artifacts/Spoolio-1.0.0.apk. Paquete com.guillecantarero.spoolio.connected, versionCode 5 y firma v2 verificados. Firma local en %USERPROFILE%\.android\debug.keystore. Pendiente de prueba física en el Pixel.

Spoolio 1.0.0 (compilación 5) usa com.guillecantarero.spoolio.connected para instalarse junto a la APK local 0.2.1. Por decisión del usuario tiene firma independiente e icono de bobina marfil/coral/carbón. La configuración de Supabase, JDK 21 y SDK 36 ya están disponibles en este PC. Conservar la nueva firma para futuras actualizaciones de Connect.

## Implementado

- Ordenación independiente y persistente del catálogo: nombre A–Z/Z–A, fabricante, material y variante. Respeta idioma, búsqueda y filtros.
- Tarjetas diferidas: se crean inicialmente ocho; las siguientes se montan al acercarse a 500 px de la zona visible. Conservan lo ya montado y `content-visibility` evita dibujar contenido lejano. Se mantienen los SVG y el acceso por teclado mediante los marcadores de carga. No es virtualización que elimine tarjetas ya visitadas: tras recorrer todo el catálogo estarán montadas todas.
- Cálculos de perfiles por ID, cantidades por perfil, filtros y ordenación reutilizados en memoria.
- Caché de lectura en almacenamiento local, aislada por URL de proyecto y cuenta, con inventario explícito en el contenido. Caduca tras siete días sin cambios guardados; se limpia al cerrar sesión, cambiar de cuenta o recibir acceso denegado. No guarda historial ni contraseñas. Si falla el almacenamiento, la app continúa con datos del servidor.
- Inicio con sesión existente: muestra la copia mientras valida contra el servidor; ante fallo de actualización se indica que puede estar desactualizada. Una caché no concede permisos ni permite escrituras offline.
- Sincronización por revisiones de catálogo, bobinas/NFC/historial y miembros/ubicaciones. La respuesta sin cambios contiene solo identificador y revisiones. La primera llamada también identifica el inventario; no necesita una consulta separada de membresía.
- Historial cargado por ficha y conservado en memoria hasta que cambia el inventario. Guardados confirmados por el servidor; lecturas y escrituras serializadas para impedir que respuestas antiguas sustituyan un guardado reciente.
- Compatibilidad con el servidor anterior: si las nuevas funciones aún no existen, se usan las RPC antiguas. Este respaldo no reduce sus descargas; la migración es necesaria para la sincronización por revisiones y el historial diferido.

## Medición local

Edge en Windows, vista de 412 × 915, catálogo de 270 perfiles, Vite de desarrollo, cinco aperturas con dos frames tras el clic:

| Medida | Antes | Después |
| --- | --- | --- |
| Mediana de apertura | 603 ms | 46–60 ms |
| Elementos bajo `main` al abrir | 35.207 | 1.642 |
| Tarjetas completas al abrir | 270 | 8 |

Prueba reproducible: `tests/catalog-performance.spec.ts`. Los tiempos dependen del equipo y no son una garantía para Pixel. No se ha medido la latencia de Supabase real ni el arranque de una APK nueva. La primera instalación sin caché todavía requiere descargar catálogo y bobinas; el ahorro consiste en una consulta inicial y excluir el historial.

## Activar en Supabase

1. Ejecutar **solo** `supabase/migrations/202611190002_sync.sql` en el SQL Editor del proyecto existente. No repetir el esquema inicial ni el SQL de reemplazo del catálogo. La migración nueva se ejecuta una vez.
2. Configurar `.env.local` según `CONTINUAR_EN_CASA.md` y reiniciar Vite. URL documentada: `https://pqumkpybdhzhyajuvdgg.supabase.co`; obtener la clave pública del panel o recuperar el archivo del PC anterior.
3. Con una cuenta real, comprobar catálogo y bobinas; abrir una ficha y su historial. Confirmar que los refrescos sin cambios devuelven solo revisiones y que un movimiento desde otra cuenta actualiza las bobinas sin descargar el catálogo.
4. Cerrar y reabrir; verificar aparición de la copia y posterior actualización. Comprobar cierre de sesión y eliminación de la caché.

Estado: migración probada localmente, **no aplicada al proyecto real desde este equipo**. No se han cambiado datos remotos.

## Estado de entrega — 04/12/2026

La APK 1.0.0 ya está generada localmente en artifacts/Spoolio-1.0.0.apk, con identidad com.guillecantarero.spoolio.connected y firma independiente según REL-02. Prueba física pendiente. La publicación del código no aplica la migración remota. Las carencias de herramientas y la exigencia de firma anterior descritas a continuación corresponden a la preparación histórica y están sustituidas por REL-02 y el estado actual del README.

## APK 1.0 — preparación histórica

Código preparado como **1.0.0 / versionCode 5**. La APK anterior sigue siendo 0.2.1 / 4. No hay APK 1.0 generada.

En este equipo no se encontraron `.env.local`, `.android-tools/`, SDK Android ni `%USERPROFILE%\.android\debug.keystore`; Java disponible es 8, no JDK 21. Estos archivos/herramientas no viajan por Git.

Para generar la APK conectada faltan configurar Supabase, instalar JDK 21 y SDK 36/Build Tools y recuperar la firma debug original del PC donde se creó 0.2.1. Su ubicación habitual allí es `%USERPROFILE%\.android\debug.keystore`; si se usó una ubicación personalizada, localizarla allí. No crear otra firma ni desinstalar la app para sortear incompatibilidad. Una vez disponibles, ejecutar `scripts/android-debug.ps1`, verificar versión/certificado y probar actualización y NFC en Pixel.
