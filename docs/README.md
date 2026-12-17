# Documentación de Spoolio

Revisado: 17/12/2026. Punto de entrada para personas y agentes después de un pull.

## Orden de lectura

1. [Estado actual](ESTADO_ACTUAL.md): entrega, desarrollo, validación y bloqueos.
2. [Requisitos y decisiones](REQUISITOS.md): qué está acordado y qué sigue siendo propuesta.
3. El documento del área afectada en la tabla siguiente.
4. [Continuar en otro equipo](CONTINUAR_EN_CASA.md) antes de ejecutar o entregar cambios.

## Referencias por área

| Documento | Contenido que mantiene |
| --- | --- |
| [ESTADO_ACTUAL.md](ESTADO_ACTUAL.md) | Resumen vigente y siguientes pasos; no historial completo. |
| [BASE_DE_DATOS.md](BASE_DE_DATOS.md) | Tablas, campos, relaciones, funciones, triggers, índices y permisos definidos por el código. |
| [MIGRACIONES_PENDIENTES.md](MIGRACIONES_PENDIENTES.md) | Registro de aplicación real de cada migración, fecha, evidencia y pendientes. |
| [ARQUITECTURA.md](ARQUITECTURA.md) | Componentes, repositorios, sesión, sincronización y almacenamiento. |
| [CATALOGO_INVENTARIO.md](CATALOGO_INVENTARIO.md) | Perfiles, unidades, muestra, movimientos, retirada, recuperación y filtros actuales. |
| [PEDIDOS_COMPRAS.md](PEDIDOS_COMPRAS.md) | Pedidos, cobro, calculadora, lista de compra y persistencia. |
| [ANDROID_NFC.md](ANDROID_NFC.md) | Flujo NFC, puente nativo, APK, firma y pruebas físicas. |
| [SUPABASE.md](SUPABASE.md) | Operación del servicio, cuentas, configuración, copias y monitor. |
| [CONTINUAR_EN_CASA.md](CONTINUAR_EN_CASA.md) | Preparar cualquier PC, ejecutar web, probar y trasladar trabajo. |
| [VALIDACION.md](VALIDACION.md) | Resultados con fecha, comandos, entorno y limitaciones. |
| [VERSIONES.md](VERSIONES.md) y [CHANGELOG.md](../CHANGELOG.md) | Flujo de ramas y cambios por entrega. |
| [MARCAS.md](MARCAS.md) | Detalle de activación de marcas y administrador. |
| [Catálogo importado](../supabase/catalog/README.md) | Fuentes, cobertura, carga original y perfiles pendientes. |
| [Representación](REPRESENTACION_BOBINAS.md), [rendimiento 1.0](RENDIMIENTO_1_0.md) | Referencias visuales y mediciones de aquella etapa. |

## Qué actualizar con cada cambio

| Cambio | Documentos afectados |
| --- | --- |
| Nueva decisión o cambio de alcance | REQUISITOS y su registro; área funcional y ESTADO_ACTUAL si cambia pendientes. |
| Tabla, campo, FK, índice, RPC, trigger o política | BASE_DE_DATOS, MIGRACIONES_PENDIENTES, arquitectura/área consumidora y VALIDACION. |
| Confirmación de SQL ejecutado en el servidor | MIGRACIONES_PENDIENTES con fecha/evidencia; ESTADO_ACTUAL sin repetir el detalle. |
| Pantalla o recorrido | Documento funcional correspondiente; REQUISITOS si cambia decisión; VALIDACION. |
| Sesión, caché, repositorios o API | ARQUITECTURA y SUPABASE; contrato SQL si cambia. |
| Herramientas, entorno, firma o despliegue | CONTINUAR_EN_CASA, SUPABASE o ANDROID_NFC; README si cambia el arranque rápido. |
| Entrega, traspaso o resultado de pruebas | ESTADO_ACTUAL, CHANGELOG, VALIDACION y VERSIONES si cambia el proceso. |

## Cómo mantener esta documentación

- Actualizar los documentos afectados junto al código, en el mismo commit. No añadir solamente una nota al final de AGENTS.md.
- Cada referencia actual lleva fecha de revisión, comportamiento vigente, archivos de implementación y límites pendientes. Corregir el texto sustituido; conservar la evolución en CHANGELOG/REQUISITOS o en `historico/`.
- Una nueva decisión explícita actualiza REQUISITOS y su registro de cambios, conservando los IDs. Una propuesta nunca pasa a confirmada por iniciativa del agente.
- Un cambio SQL actualiza BASE_DE_DATOS y el registro de migraciones. Registrar qué objeto crea/cambia, dependencias, compatibilidad y cómo verificarlo. No editar una migración aplicada para simular una nueva: añadir otra.
- Solo marcar una migración como aplicada cuando exista confirmación del usuario o comprobación del servidor. Anotar fecha y evidencia sin datos personales ni secretos. Publicar un archivo SQL no es desplegarlo.
- Un cambio de entrega/configuración actualiza ESTADO_ACTUAL, preparación de equipos y, cuando corresponda, ANDROID_NFC. La autorización de una APK anterior no autoriza otra.
- VALIDACION distingue ejecutado, fallido y pendiente; no extrapolar pruebas web a Android ni PGlite al servidor real.
- Antes de entregar, revisar enlaces locales, rutas de código y contradicciones entre documentos. Si falta evidencia, escribir «no confirmado».

El código y las migraciones definen la implementación; REQUISITOS recoge las decisiones; el registro de migraciones describe el despliegue confirmado. Si difieren, señalar la diferencia y corregirla, sin inventar el estado remoto.

Git transporta únicamente cambios confirmados y publicados en la rama que se descarga. No transporta `.env.local`, firmas, APK, datos del navegador ni el estado de Supabase. Los documentos de `historico/` son contexto, no instrucciones vigentes.
