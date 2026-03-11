# Ruta Escolar Montenegro - Fix WhatsApp 3154137032

## Qué se corrigió
- Se rehízo la interfaz para que no quede en blanco.
- Se creó una bandeja real de mensajes.
- Se normaliza el número `3154137032` a `573154137032` automáticamente.
- Se agregó botón de prueba para enviar al número 3154137032.
- Se mantuvieron los botones principales: iniciar ruta, estudiante subió, avisar actual, avisar barrio, alistamiento, llegada, generar con IA, poner en bandeja y enviar.

## Para probar
1. Sube la carpeta web a GitHub Pages o ábrela con un servidor local.
2. Despliega `backend/cloudflare-worker.js` en Cloudflare Workers.
3. Crea los secretos:
   - `API_KEY`
   - `WHATSAPP_TOKEN`
   - `PHONE_NUMBER_ID`
4. En la web selecciona modo `WhatsApp Business`.
5. Pega la URL del Worker y la API key.
6. Pulsa `Probar backend`.
7. Pulsa `Enviar prueba al 3154137032`.

## Nota
Si Meta está en modo de desarrollo, el destinatario de prueba debe estar autorizado en la configuración de la app.
