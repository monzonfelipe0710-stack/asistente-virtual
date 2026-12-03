# Asistente Virtual

Asistente virtual para trámites de la Subsecretaría de Recursos Humanos de la Provincia de Formosa. Los ciudadanos consultan los trámites en un chat, ven los requisitos y descargan los documentos. El personal gestiona las solicitudes, los trámites, los usuarios, las calificaciones y los reportes desde un panel de administración.

## Desarrollo

Hace falta Node.js y el servidor en marcha en el puerto 3000. El servidor está en la carpeta `server` del repositorio.

Primero se instalan las dependencias y después se inicia la app.

```powershell
npm install
npx expo start
```

Para la versión web en modo producción, la que usa `demo/marco-iphone.html`, se inicia en el puerto 5173, minificada y con la caché limpia.

```powershell
npx expo start --web --port 5173 --no-dev --minify -c
```
