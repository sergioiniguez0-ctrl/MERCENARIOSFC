# Actualización de fin de año 2026

Base del repositorio real: 5d19b10a534d24fb477f0000c2858585d07429ab.

La entrada principal ahora carga la interfaz de la temporada, con datos reales desde /api/club. Se conservan players, matches, votes, credenciales y misiones. No se ejecuta ninguna inicialización de datos inventados. La gestión anterior continúa disponible, con sesión obligatoria, en ?gestion=1 para conservar la carga de partidos, PIN y convocatorias.

## Datos nuevos

- mercenarios/shared/storage/season2026: gala, equipos ideales, especialistas, rangos asociados al perfil, jugadas, diario adicional, partidos externos e historial de premios. Control de revisión y transacciones; máximo 850 KB por edición.
- mercenarios/shared/storage/playerPortrait:ID: imagen comprimida en documento separado. El perfil conserva solo la URL que sirve /api/club. Subida exclusiva del administrador, JPG/PNG/WebP, máximo 350 KB en base64.
- ageRange en el perfil. No se modifica la edad histórica ni los resultados existentes.

La galería incluye 21 retratos optimizados. Las fotos se asocian por nombre o apodo conocido; el administrador puede elegir entre los retratos preparados o subir otro. No se asigna automáticamente Zica a Zicario sin una identificación explícita. Emi no tiene foto preparada y sus registros existentes se conservan.

## Acceso

El público recibe totales generales, resultados sin participantes y diario publicado. El detalle de los partidos, votos y la convocatoria requieren sesión también en la API anterior.

Cada jugador solo puede modificar sus elecciones de gala; el administrador puede auditarlas, pero no inventar votos ajenos. Los ganadores se calculan en el servidor al cierre. Los equipos respetan tamaño y candidatos únicos. El rango de edad es obligatorio para votar; juvenil exige 18–21. El historial cerrado se calcula en servidor y no acepta ganadores enviados por el navegador.

Los relatos conservan autor y protagonistas. Votarlos no modifica el ranking; está prohibido votar publicaciones propias. Partidos externos y gala usan registros separados de los oficiales F8/F9.

## Validación

npm test; npm run verify:season; npm run verify:legacy; npm run verify:upgrade; npm run verify:missions; npm run build.

Se corrigió la edición de bio del perfil, que las pruebas y la documentación existente contemplaban. Las pruebas de puntuación se actualizaron al algoritmo progresivo vigente; no se modificó rating.js. El doble de almacenamiento de misiones ahora devuelve valor nulo para documentos inexistentes, igual que el adaptador real.

## Publicación y límites

Usar la configuración privada ya existente en Vercel: FIREBASE_SERVICE_ACCOUNT, CLUB_SESSION_SECRET y acceso administrador. Las reglas Firestore siguen denegando el acceso directo del navegador. El servidor usa Firebase Admin.

La rama debe superar la compilación de Vercel antes de integrarse a main. El acceso real con PIN y las escrituras deben comprobarse con cuentas autorizadas; las pruebas automáticas usan una base en memoria. No confundir esas pruebas con haber cambiado el Firebase publicado.

Mantener la versión anterior de Vercel para volver atrás. Los documentos nuevos no reemplazan el historial; cambios posteriores de fotos/perfil persisten aunque se restaure el frontend anterior. No se borraron jugadores reales ni estadísticas.
