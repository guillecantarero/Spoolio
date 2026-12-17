# Arquitectura de la aplicación

Revisado: 17/12/2026. Implementación de referencia: `src/` y `supabase/migrations/`; estado desplegado en [migraciones](MIGRACIONES_PENDIENTES.md).

React + TypeScript + Vite forman la interfaz. Capacitor 8 contiene la web en Android y expone el lector NFC. No hay un servidor Node de negocio propio: en modo remoto se usa Supabase Auth y PostgreSQL mediante RPC.

```mermaid
flowchart TD
  UI[React: main y pantallas] --> Repo[Contrato Repository]
  Repo --> Local[LocalDemoRepository]
  Repo --> Remote[SupabaseRepository]
  Local --> Storage[Almacenamiento demo del dispositivo]
  Remote --> RPC[RPC PostgreSQL y RLS]
  Auth[RemoteSession y Supabase Auth] --> Remote
  NFC[NfcRadar y puente Capacitor] --> UI
```

## Mapa de código

| Responsabilidad | Archivos |
| --- | --- |
| Arranque, navegación, ficha y formularios de bobina | `src/main.tsx` |
| Tipos y comandos de inventario/demo | `src/domain.ts`, `src/repository.ts` |
| Sesión, login, logout y cambio de contraseña | `src/RemoteSession.tsx`, `src/supabaseRepository.ts`, `src/PasswordSettings.tsx` |
| Caché remota y revisiones | `src/remoteCache.ts`, `src/supabaseRepository.ts` |
| Catálogo y representación | `src/FilamentForm.tsx`, `src/CatalogCard.tsx`, `src/BobinaIcono.tsx`, `src/HeliceIcono.tsx`, `src/FinishSvg.tsx`, `src/SampleIcon.tsx` |
| Ubicación, cantidad, retirada y recuperación | `src/SpoolLocationButton.tsx`, `src/SpoolAmountButton.tsx`, `src/RetireForm.tsx`, `src/RetiredSpoolActions.tsx` |
| Búsqueda/filtros/orden/carga progresiva | `src/InventoryControls.tsx`, `src/inventoryFilters.ts`, `src/filamentNames.ts`, `src/inventoryOrder.ts`, `src/catalogOrder.ts`, `src/DeferredCard.tsx`, `src/FilamentScrollList.tsx` |
| Pedidos y compras | `src/work.ts`, `src/useWork.ts`, `src/Orders.tsx`, `src/ShoppingList.tsx` |
| Marcas | `src/brands.ts`, `src/useBrands.ts`, `src/BrandSettings.tsx` |
| NFC y dispositivo | `src/nfc.ts`, `src/NfcRadar.tsx`, `src/NfcScanButton.tsx`, `src/deviceInfo.ts`, `src/DeviceSettings.tsx`, `src/BenchyAnimation.tsx` |
| Estilo | `src/style.css`, `src/theme.css` y estilos de animación |

## Repositorios y guardado

`Repository.read()` puede ser asíncrono. `execute()` devuelve el estado tras guardar; las lecturas parciales se combinan en el adaptador remoto. `readHistory`, `readWork`/`saveWork` y `readBrands`/`addBrand` separan los conjuntos secundarios. Suscribir/peek permite mostrar caché y cambios de estado.

- Demo: `applyCommand`/`applyWork`, snapshot local, `navigator.locks` para serializar escrituras. No simula Auth real. Los ejemplos se instalan solo en demo y se identifican como tales.
- Remoto: operaciones serializadas por instancia; servidor valida membresía, versión/perfil esperado y actor JWT. No presentar éxito antes de respuesta; no hay cola offline ni caída automática a la demo al fallar el servidor.
- Inventario: `sp_sync` devuelve solo catálogo/inventario/personas cambiados. Si faltan las RPC modernas, hay respaldo a `sp_snapshot`/`sp_command`; nunca por falta de permisos. Funciones nuevas específicas muestran error de migración ausente.
- Historial: se solicita al abrir ficha y se invalida con la revisión de inventario.
- Refresco: inventario cada 15 s cuando procede, al recuperar foco y antes de identificar UID. Evita refrescar mientras se edita/guarda. `useWork` consulta al montarse, cada 15 s y con foco/storage; la instancia de compras está montada en App, no solo al abrir el carrito. `useBrands` carga al montarse/cambiar actor y ofrece refresco explícito; no participa en las revisiones del inventario.

## Sesión y almacenamiento

Supabase conserva/renueva sesión; no guardamos contraseñas. Logout local limpia caché de la cuenta y descarta respuestas pendientes. La revocación de acceso limpia la copia del inventario. La UI requiere miembro y ubicación personal.

| Datos | Persistencia |
| --- | --- |
| Inventario demo | `spoolio.demo.v1` en localStorage por origen/dispositivo. |
| Pedidos/compras demo | `spoolio.demo.work.v1`. |
| Marcas demo | `spoolio.demo.brands.v1`. |
| Inventario remoto | `spoolio.remote.v1:<proyecto>:<actor>`; incluye inventario/revisiones y caduca a 7 días; excluye eventos. Solo lectura. |
| Pedidos/compras remotos | Memoria de `useWork`; no caché persistente del inventario. |
| Preferencias | Tema, idioma de nombres, orden y vista en claves `spoolio.*` locales. |
| Sesión Auth | Gestionada por el SDK Supabase con persistencia y renovación. |

La caché valida cuenta y referencias, puede estar desactualizada y no permite escrituras offline. Un fallo de caché no invalida un guardado confirmado por servidor. Los datos demo de móvil, PC y distintos puertos no son el inventario real compartido.

## Contratos que deben mantenerse

- Cambios de modelo: adaptar dominio, repositorios, SQL y pruebas de forma compatible; documentar migración de datos si se necesita.
- No mezclar UID con autorización, propiedad con ubicación, ni catálogo con unidades.
- No borrar historial al retirar; borrado definitivo es una operación distinta y confirmada.
- No versionar configuración secreta, claves administrativas ni firmas Android.
- Validación: unitarias/dominio, SQL PGlite y E2E Edge; las pruebas nativas siguen separadas.
