# Asistente Virtual

Asistente virtual para trámites de la Subsecretaría de Recursos Humanos de la Provincia de Formosa. Los ciudadanos consultan los trámites en un chat, ven los requisitos y descargan los documentos. El personal gestiona las solicitudes, los trámites, los usuarios, las calificaciones y los reportes desde un panel de administración.

## Desarrollo

Hace falta Node.js y el servidor en marcha en el puerto 3000. El servidor está en la carpeta `server` del repositorio.

Primero se instalan las dependencias y después se inicia la app.

```powershell
npm install
npx expo start
```

## Demo en el marco de iPhone

`demo/marco-iphone.html` muestra la app dentro de un iPhone. Carga la versión web de la app desde `http://localhost:5174`.

La versión web se inicia en modo producción en el puerto 5174, minificada y con la caché limpia.

```powershell
npx expo start --web --port 5174 --no-dev --minify -c
```

Después se abre `demo/marco-iphone.html` en el navegador.

### Puertos

| Puerto | Qué corre |
| --- | --- |
| 3000 | Servidor (`server`) |
| 5173 | Front web (`client`) |
| 5174 | Versión web de la app mobile, la que usa el marco de iPhone |

No se usa el 5173 porque lo ocupa el front web. Si la app mobile también se iniciara en el 5173, la que arranca primero se queda con el puerto y el marco puede terminar mostrando el front web.

### CORS

El servidor solo acepta pedidos de los orígenes que figuran en `CORS_ORIGIN` de `server/.env`, que por defecto es `http://localhost:5173`. Para que la versión web de la app pueda hablar con el servidor hay que agregar el 5174 y reiniciar el servidor.

```
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

En el celular o el emulador con `npx expo start` no hace falta, porque la app nativa no pasa por CORS.
