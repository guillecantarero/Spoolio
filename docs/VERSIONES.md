# Versiones y trabajo entre equipos

Flujo acordado el 4 de diciembre de 2026.

- `main`: entregas finales. Cada entrega se identifica con una etiqueta anotada e inmutable, como `v1.0.0`.
- `develop`: integración y pruebas de la próxima entrega.
- `feature/nombre`: nueva funcionalidad, creada desde `develop`.
- `fix/nombre`: corrección normal, creada desde `develop`.
- `hotfix/nombre`: corrección urgente de una entrega, creada desde `main`; integrar después tanto en `main` como en `develop`.

No crear ramas por ordenador. Una rama representa una tarea y puede continuarse desde casa o desde el trabajo. Antes de cambiar de PC, guardar y subir los commits de esa rama; en el otro PC, actualizarla antes de editar. No trabajar simultáneamente sobre la misma rama desde ambos equipos.

## Empezar una tarea

Con el árbol de trabajo limpio:

```powershell
git switch develop
git pull --ff-only
git switch -c feature/nombre
```

Guardar los archivos de la tarea con `git add <archivos>`, crear un commit y compartir la rama:

```powershell
git commit -m "Describe el cambio"
git push -u origin feature/nombre
```

En el otro PC: `git fetch origin`, `git switch feature/nombre` y `git pull --ff-only`. Si la rama aún no existe localmente, usar `git switch --track origin/feature/nombre`. Después de actualizar dependencias, ejecutar `npm.cmd ci`.

## Integrar y publicar

1. Abrir una pull request de la rama de tarea hacia `develop`, revisar el cambio y ejecutar las comprobaciones del README.
2. Preparar la versión final en `develop`: actualizar juntos `package.json`, `package-lock.json`, versión Android y notas de entrega. Incrementar `versionCode` para cada nueva APK.
3. Validar build, pruebas unitarias, E2E y las comprobaciones físicas aplicables. Registrar por separado lo pendiente.
4. Integrar mediante pull request de `develop` a `main`. Etiquetar el commit final con `git tag -a vX.Y.Z -m "Spoolio X.Y.Z"` y publicar con `git push origin main vX.Y.Z`.
5. Incorporar en `develop` cualquier cambio exclusivo de `main`. No mover ni reutilizar etiquetas ya publicadas.

Versiones: `1.0.1` para correcciones, `1.1.0` para funciones compatibles y `2.0.0` para cambios incompatibles. Las entregas intermedias pueden identificarse como `1.1.0-beta.1`; no hace falta etiquetar cada commit de desarrollo.

Las APK, firmas y `.env.local` no se guardan en Git. Una publicación de código no demuestra validación física ni aplica migraciones al servidor. Las protecciones de ramas en GitHub son una configuración independiente; este documento no implica que estén activadas.
