# Clips del club

Implementación preparada, pendiente de activar y probar con un archivo real. En «Lo que dejó la fecha» el administrador carga MP4/WebM hasta 25 MiB y 60 segundos. Los miembros autenticados reproducen los clips dentro de la página. No modifica partidos, puntajes ni votos.

## Activación por el propietario

1. Revisar precios y habilitar Blaze/Cloud Storage en el proyecto Firebase, con alertas de presupuesto. Esto requiere una cuenta de facturación; el código no la activa.
2. Crear/elegir un bucket privado. Configurar `CLUB_VIDEO_BUCKET` en Vercel con su nombre exacto, sin `gs://`. Se reutilizan `FIREBASE_SERVICE_ACCOUNT`, `CLUB_SESSION_SECRET` y `CLUB_ORIGIN` existentes. Nunca colocar credenciales en el frontend.
3. Dar a esa cuenta de servicio permisos de crear y leer objetos en ese bucket (y acceso Firestore existente). Mantener las reglas Firebase para clientes cerradas: las autorizaciones se emiten desde el servidor. No dar acceso público al bucket.
4. Configurar CORS del bucket con este JSON mediante `gcloud storage buckets update gs://NOMBRE --cors-file=docs/video-cors.json`. Ajustar el origen si cambia el dominio.
5. Desplegar y probar: administrador carga un clip pequeño; un jugador lo reproduce; una sesión anónima recibe 401; un jugador no puede preparar cargas. Comprobar reproducción en Android y computadora.

## Límites y funcionamiento

El archivo viaja directo al bucket mediante un formulario firmado que vence a los diez minutos; no pasa por Vercel ni se guarda en Firestore. El servidor comprueba tamaño, MIME y cabecera del contenedor antes de publicarlo. La duración se comprueba en el navegador, no se decodifica en el servidor. No hay transcodificación: usar MP4 H.264/AAC para mayor compatibilidad.

Máximo diez intentos de carga por día del club (día UTC). Los enlaces de reproducción son firmados y vencen a los cinco minutos; quien reciba ese enlace puede usarlo durante ese período. Los videos no aparecen a visitantes sin sesión. Hasta cien clips publicados en esta primera versión; archivar antes de superar ese volumen.

Las cargas interrumpidas pueden dejar objetos pendientes: revisar y eliminar manualmente los objetos sin publicación y sus documentos pendientes. Los publicados se conservan. No aplicar borrado automático a todo el prefijo. La facturación y el almacenamiento no han sido activados ni comprobados desde este cambio.

Referencias: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024 y https://cloud.google.com/storage/docs/access-control/signed-urls
