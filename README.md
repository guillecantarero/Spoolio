# Spoolio

Inventario compartido de filamento, catálogo, NFC, pedidos y lista de compra. React/TypeScript/Vite, Supabase PostgreSQL/Auth y Capacitor Android.

Versión **1.2.0 / Android 9**. APK generada localmente en `artifacts/Spoolio-1.2.0.apk` (no incluida en Git); validación física pendiente.

## Empezar o continuar

**Leer primero [docs/README.md](docs/README.md) y [el estado actual](docs/ESTADO_ACTUAL.md).** La documentación por áreas se actualiza junto al código y distingue implementación, despliegue confirmado y propuestas.

| Referencia | Contenido |
| --- | --- |
| [Base de datos](docs/BASE_DE_DATOS.md) | Tablas, campos, relaciones, funciones, triggers, índices y permisos. |
| [Migraciones](docs/MIGRACIONES_PENDIENTES.md) | Qué está confirmado en Supabase y qué falta verificar. |
| [Arquitectura](docs/ARQUITECTURA.md) | Componentes, sesión, repositorios, sincronización y almacenamiento. |
| [Catálogo e inventario](docs/CATALOGO_INVENTARIO.md) | Perfiles, unidades, muestra, movimientos, retirada y recuperación. |
| [Pedidos y compras](docs/PEDIDOS_COMPRAS.md) | Estados, pendiente de cobro, calculadora y carrito. |
| [Android/NFC](docs/ANDROID_NFC.md) | Flujo nativo, APK, firma y límites de validación. |
| [Preparar otro equipo](docs/CONTINUAR_EN_CASA.md) | Entorno, preview, pruebas y continuidad. |
| [Requisitos](docs/REQUISITOS.md), [validación](docs/VALIDACION.md), [versiones](docs/VERSIONES.md) | Decisiones, evidencia y flujo de publicación. |

## Ejecutar en PC

Node 22+ y npm; Edge instalado para E2E. En Windows:

```powershell
npm.cmd ci
$env:VITE_DATA_MODE='local'
npm.cmd run dev -- --port 5219 --strictPort
```

Abrir http://127.0.0.1:5219 (usar puerto libre). Demo local con datos separados de Supabase. Para conectar, crear `.env.local` desde `.env.example` con URL/clave pública y modo supabase; quitar cualquier override local de la consola y reiniciar. [Instrucciones completas](docs/CONTINUAR_EN_CASA.md).

No incluir secretos, claves privilegiadas ni firmas en Git. No importar automáticamente ejemplos o datos reales del móvil.

## Entregas y cambios

Última entrega registrada: **1.1.2 / Android 8**. Hay cambios web posteriores; el detalle y pendientes están en [ESTADO_ACTUAL](docs/ESTADO_ACTUAL.md), evitando duplicar aquí el estado de cada módulo. APK nueva solo ante petición explícita.

[CHANGELOG](CHANGELOG.md) conserva entregas. Las antiguas notas acumuladas de este README están en [el histórico](docs/historico/README_antes_20261217.md) y no son instrucciones vigentes. Git comparte únicamente archivos publicados en la rama descargada, no la base remota, configuración, APK ni firma.
