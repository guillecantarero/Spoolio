# Operación de Supabase

Revisado: 17/12/2026. Para estructura consultar [BASE_DE_DATOS](BASE_DE_DATOS.md); para aplicación confirmada consultar [MIGRACIONES_PENDIENTES](MIGRACIONES_PENDIENTES.md). Esta guía no sustituye ese registro.

## Servicio y configuración

Backend provisional acordado: Supabase PostgreSQL/Auth. No desplegar NUC ni cambiar infraestructura sin nueva decisión. `.env.example` define `VITE_DATA_MODE`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. La configuración de cada PC está en `.env.local`, fuera de Git; no asumir que existe tras descargar código.

Modo remoto: `VITE_DATA_MODE=supabase`, URL HTTPS del proyecto y clave pública publishable/anon. Nunca service_role, sb_secret ni contraseña SQL en cliente o repositorio. Reiniciar Vite después de cambiar entorno; un build incorpora las variables de ese equipo.

Auth conserva/renueva sesión y requiere membresía y ubicación personal. Crear cuenta no concede acceso. Configuración permite logout local y cambio de contraseña actual/nueva/confirmación. No hay alta pública en la app; la desactivación de registros en el panel sigue pendiente de confirmación, no deducirla de que falte un formulario de registro.

## Instalación existente frente a instalación nueva

Las cuentas iniciales y membresías de Guillermo, Juan y Óscar se confirmaron en noviembre. No ejecutar bootstrap ni reemplazar catálogo en el proyecto existente. Aplicar solo cambios pendientes tras comprobar estado.

Para una instalación nueva: preparar Supabase/Auth, aplicar migraciones en orden respetando dependencias y crear miembros/ubicaciones con un procedimiento administrativo. La migración de marcas necesita el perfil Guillermo ya configurado; no ejecutar todos los SQL sobre una base vacía sin preparar esa dependencia. `supabase/bootstrap.example.sql` es una plantilla con marcadores, no datos reales ni un importador.

No importar automáticamente datos demo o del móvil. Acordar exportación/mapeo antes de migrar datos reales, preservando UID, historial y ubicaciones.

## Seguridad y consistencia

RLS permite lecturas a miembros; escritura por RPC transaccional, actor JWT y fecha de servidor. Versión esperada para unidades/pedidos/compras; perfil esperado para catálogo. No hay escrituras offline. Sincronización/caché detalladas en [ARQUITECTURA](ARQUITECTURA.md).

La salud `sp_health=ok` y el rechazo de lectura anónima fueron comprobados; no prueban login, configuración Auth actual ni todas las operaciones. Una prueba SQL local tampoco demuestra que se aplicara al servidor.

## Copias y monitor

- Monitor en `scripts/monitor`: solo lee sp_health con clave pública. Tres horarios con retraso aleatorio, sin datos personales ni escrituras; no garantiza evitar pausas y no tiene notificación externa. Instalación en el mini PC no confirmada.
- Consultar sus archivos de configuración antes de instalarlo; no convertir la existencia de scripts en un servicio desplegado.
- No hay copia/restauración remota verificada registrada. Preparar copias por un canal administrativo seguro y comprobar restauración antes de considerarlas operativas. No almacenar credenciales en Git.
- Exportación JSON local incluye inventario y work de demostración; no sustituye copia PostgreSQL/Auth y no hay importador automático.

## Validación operativa

Registrar fecha, entorno y resultado de login/persistencia, consulta entre miembros, escritura concurrente, rechazo sin membresía y errores de conexión. Usar cuentas/datos de prueba autorizados, sin borrar datos reales para probar. Registrar configuración Auth, monitor o copias solo tras verificarlos. Evidencia en [VALIDACION](VALIDACION.md), despliegues en el [registro de migraciones](MIGRACIONES_PENDIENTES.md).
