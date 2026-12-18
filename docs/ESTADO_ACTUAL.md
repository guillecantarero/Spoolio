# Estado actual

Revisado: 17/12/2026. Describe el código de esta línea de trabajo y la última evidencia registrada; no es una consulta en vivo al servidor ni al teléfono.

| Área | Estado |
| --- | --- |
| Entrega preparada | 1.2.0, Android `versionCode 9`, paquete `com.guillecantarero.spoolio.connected`. Publicación en main y etiqueta `v1.2.0` no confirmadas. |
| Desarrollo posterior | Rama de tarea `feature/recuperar-bobinas-cobros`, basada en develop. Recuperación/borrado de retiradas, muestra en ficha, pendiente de cobro y filtros combinables implementados en web. Incluidos en la APK 1.2.0 autorizada en esta tarea. |
| Versiones del código | package.json/package-lock.json y Android actualizados a 1.2.0/9. |
| Base de datos | Esquema inicial y migraciones de sincronización, pedidos, NFC y acabados confirmados. Aplicación de marcas y recuperación/borrado no confirmada; consultar [registro](MIGRACIONES_PENDIENTES.md). |
| Catálogo real | Carga de 270 perfiles confirmada el 19/11/2026; 17 pendientes documentados. Es un dato de aquella carga, no un recuento en vivo. No repetir reemplazo destructivo. |
| Validación de cambios web | Build correcto; 50/50 pruebas unitarias/SQL. 27/27 E2E correctos en la ejecución final. Build Android y firma APK verificados; capturas cuadrícula/lista y temas revisadas. [Detalles](VALIDACION.md). |
| Remoto y teléfono | La actualización desde 1.1.2 falló; ambas APK tienen certificados distintos. Recuperar la firma original antes de volver a instalar. Validación autenticada y prueba física pendientes. |

## Funciones vigentes

- Inventario compartido por miembros con ubicaciones, no propietarios; catálogo distinto de las unidades físicas.
- Auth Supabase, lectura por revisiones y caché de lectura; escrituras confirmadas por servidor. Demo local separada.
- Catálogo con nombres ES/EN, colores, acabado, translucidez, muestra y lista de marcas.
- Alta/edición/movimiento/retirada de bobinas y etiquetas NFC. La ficha de retirada permite recuperar o eliminar definitivamente; necesita la nueva RPC en remoto.
- Pedidos/calculadora/lista de compra. Pendiente de cobro superior suma solo pedidos en curso; Completado/Cancelado se excluyen.
- Configuración: tema, idioma de nombres, cuenta, contraseña remota, marcas, estado/versión del dispositivo y unidades retiradas.

## Filtros y orden — 17/12/2026

Implementados controles compactos, ventana de filtros combinables y orden por ubicación con perfiles agrupados dentro de cada ubicación. Recorrido de filtros, limpieza, cero resultados, persistencia al cerrar y Catálogo validado en Edge móvil; Mis bobinas/NFC validado en la batería general. Capturas claro/oscuro revisadas; ajustes finales de contraste y texto verificados. Flujo de entrega autorizado: rama `feature/recuperar-bobinas-cobros` → PR a `develop` → PR a `main` y etiqueta `v1.2.0`. APK local en `artifacts/Spoolio-1.2.0.apk`, fuera de Git. Detalle funcional en [CATALOGO_INVENTARIO](CATALOGO_INVENTARIO.md).

## Próximos pasos y propuestas

1. Confirmar aplicación real de las migraciones de marcas y de bobinas retiradas; actualizar el registro con evidencia. Preguntar por el SQL no constituye confirmación de ejecución.
2. Validar nuevas operaciones con cuentas reales antes de una entrega plenamente validada. Benchy pasa en la ejecución web más reciente; esto no valida NFC físico.
3. En casa, localizar la clave original de 1.1.2 y preparar la actualización con la firma correcta según [Android y NFC](ANDROID_NFC.md); no desinstalar ni borrar datos.
4. Borrado automático a los 30 días: propuesta del usuario, aún sin decisión cerrada; no existe job ni trigger de purga.
5. Autorizada la APK 1.2.0 en esta tarea. Cualquier APK posterior requiere petición explícita.

No se confirma despliegue de monitor, copias verificadas ni cambio a NUC. Las preferencias de cada PC y puertos de preview no son configuración compartida.

## Al actualizar esta página

Sustituir el estado anterior en cada fila; mover las entregas pasadas a CHANGELOG y los resultados detallados a VALIDACION. Indicar la rama de trabajo al preparar un traspaso, sin afirmar que los cambios están publicados si no se ha comprobado el push.
