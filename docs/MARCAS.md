# Marcas compartidas

Revisado: 17/12/2026. La aplicación real de [202612090003_brands.sql](../supabase/migrations/202612090003_brands.sql) sigue sin confirmar en el [registro de migraciones](MIGRACIONES_PENDIENTES.md), que mantiene el estado vigente. Comprobar primero si ya existe; ejecutar una sola vez únicamente si falta. No repetir el bloque `aplicar-pendientes-20261209.sql`.

Antes de aplicarla, comprueba el perfil que tendrá permiso para añadir marcas:

```sql
select "inventoryId", id, name from public.sp_members
where lower(btrim(name)) = 'guillermo';
```

Debe aparecer exactamente tu perfil por inventario. La migración se cancela si no aparece ningún Guillermo o hay varios en el mismo inventario. El permiso queda guardado por el ID de la cuenta y sobrevive a posteriores cambios del nombre visible.

La migración incorpora todas las marcas que figuran en `sp_filaments`, añade Bambu Lab, Winkle, Overture, SUNLU, eSUN, Polymaker, Anycubic, Creality, ELEGOO y Jayo, y unifica Bambu/Bambu lab. Los compañeros pueden seleccionar las marcas y ver la lista en Configuración. Solo el administrador puede añadir otra. El servidor rechaza nombres libres enviados desde versiones antiguas de la app.
