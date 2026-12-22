# Videos MP4 del club

El administrador carga MP4 de hasta 100.000.000 bytes en Multimedia. Los usuarios con PIN pueden listarlos y reproducirlos; no hay acceso anónimo. El archivo viaja directo del navegador a Cloud Storage mediante una sesión de carga limitada al objeto y al tamaño declarado. El servidor verifica tamaño, MIME y cabecera MP4 antes de publicar. La reproducción utiliza enlaces firmados temporales y la generación verificada del objeto.

## Activación

1. En el proyecto Firebase existente, activar Storage y crear un bucket si todavía no existe. Firebase exige el plan Blaze; la activación de facturación se realiza por el titular de la cuenta.
2. La app reutiliza `FIREBASE_SERVICE_ACCOUNT`, ya configurada para Firestore. La cuenta de servicio necesita `storage.buckets.get` y permisos de crear, leer y borrar objetos en el bucket. No publicar el bucket ni abrir sus reglas a usuarios anónimos.
3. Los nombres predeterminados `PROJECT_ID.firebasestorage.app` y `PROJECT_ID.appspot.com` se detectan automáticamente. Para otro bucket, configurar `FIREBASE_STORAGE_BUCKET` en Vercel y desplegar de nuevo.
4. Abrir Multimedia como administrador y pulsar **Comprobar almacenamiento**. La comprobación revisa la existencia/acceso al bucket; una primera carga real confirma los permisos de escritura y lectura.
5. Subir un MP4 pequeño, verlo con un usuario con PIN y comprobar el bloqueo sin sesión. La carga debe realizarse manteniendo la pantalla abierta. Exportar H.264/AAC para máxima compatibilidad entre celulares.

La app no crea buckets ni habilita facturación automáticamente. Los archivos no atraviesan el límite de cuerpo de las funciones de Vercel. Las cargas pendientes no aparecen en la galería. Si falla la verificación tras transferir, usar **Reintentar publicación**; si falla la transferencia, reintentar la carga (se retira el objeto anterior al iniciar de nuevo). La sesión de carga de Google puede persistir temporalmente después de cerrar la pantalla; revisar y retirar periódicamente objetos pendientes si se abandona una carga. Los enlaces de reproducción expiran en una hora; **Volver a abrir video** genera uno nuevo. Un usuario con acceso puede compartir ese enlace durante su vigencia.

## Validación

`node --test scripts/verify-videos.mjs` cubre acceso, sesiones revocadas, administración, tamaño, formato, publicación, reproducción privada y configuración ausente. Ejecutar también `npm test` y `npm run build`.
