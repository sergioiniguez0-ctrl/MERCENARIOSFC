# Mercenarios FC · Actualización de fin de año 2026

Interfaz del club conectada a Firebase a través de `/api/club`: álbum de jugadores, fotos, gala anual, equipos ideales F5/F6/F8/F11, especialistas, jugadas, estadísticas generales, resumen personal, diario, sponsors y placas para compartir.

Se conservan los jugadores, IDs, partidos, puntuación progresiva, PIN y misiones existentes. El frontend de producción no inicializa partidos ni votos de ejemplo. La gestión anterior de partidos, convocatorias, jugadores y PIN sigue disponible con sesión en `?gestion=1`.

## Desarrollo

Requiere Node.js 22 o superior.

```sh
npm ci
npm run dev
npm test
npm run verify:season
npm run verify:legacy
npm run verify:upgrade
npm run verify:missions
npm run build
```

El desarrollo utiliza el servidor existente de `scripts/dev-server.mjs`. Configurar las variables privadas descritas en [ACTIVACION.md](ACTIVACION.md); nunca usar secretos `VITE_` ni subir credenciales a Git.

## Accesos y fotos

El público ve estadísticas generales, resultados y diario publicado. Los usuarios acceden a los detalles y eligen con su propio PIN. El administrador audita la gala; no puede emitir votos en nombre de otros jugadores. Para su voto personal debe ingresar con su PIN de jugador.

En Administrar se pueden elegir retratos preparados o subir una imagen JPG/PNG/WebP. La foto se optimiza en el navegador y se guarda en un documento separado de Firestore; el perfil conserva su URL. Se reutiliza en álbum, listas, equipos, premios y placas.

La API valida rango de edad, identidad del votante, cierre, candidatos y tamaño de los equipos. Los resultados anuales y archivos de ganadores se calculan en el servidor.

Ver [revisión de lanzamiento](docs/REVISION_LANZAMIENTO_2026.md) para registros nuevos, límites y validación. La rama de actualización no debe integrarse a main hasta resolver sus pendientes de publicación y comprobar Vercel.
