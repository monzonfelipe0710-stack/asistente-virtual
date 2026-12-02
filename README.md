# ChatAP — Asistente Virtual

Proyecto final de Práctica Profesional III. Asistente virtual para trámites de la Subsecretaría de Recursos Humanos de la Provincia de Formosa. Expo + React Native, corre en Android y iOS desde el mismo código.

## Desarrollo

```bash
npm install
npx expo start
```

Presioná `a` (Android), `i` (iOS) o `w` (web) en la terminal, o escaneá el QR con Expo Go.

Para la versión web en modo producción, la que usa `demo/marco-iphone.html` (en el puerto 5173, minificada y con la caché limpia):

```bash
npx expo start --web --port 5173 --no-dev --minify -c
```

## Estructura

El código está en `src` y se divide por tipo de archivo.

- `app` tiene las rutas y los layouts. Expo Router arma la navegación con esta carpeta.
- `pages` tiene el código de cada pantalla. Cada ruta de `app` solo exporta su pantalla.
- El resto de las carpetas guarda componentes, hooks, servicios, estado, utilidades, constantes, tipos y el tema.

```
src/
  app/                       Rutas y layouts
    _layout.tsx              Raíz: fuentes, sesión, avisos y la lista de pantallas
    +not-found.tsx           Dirección que no existe
    +html.tsx                HTML base de la versión web
    perfil.tsx               /perfil
    (ciudadano)/             Grupo con menú lateral, no aparece en la dirección
      _layout.tsx            Menú lateral del ciudadano
      index.tsx              /            El chat
      chats.tsx              /chats
      descargas.tsx          /descargas
    (publico)/               Grupo sin layout propio
      login.tsx              /login
      recuperar.tsx          /recuperar
      restablecer.tsx        /restablecer
      cambiar-password.tsx   /cambiar-password
    admin/
      _layout.tsx            Control de entrada, menú del panel y permisos por pantalla
      index.tsx              /admin       Resumen
      solicitudes.tsx · tramites.tsx · usuarios.tsx · calificaciones.tsx · reportes.tsx
  pages/                     Código de cada pantalla, con la misma división que app
    publico/ · ciudadano/ · admin/
    PerfilPantalla.tsx · NoEncontradaPantalla.tsx
  componentes/
    ui/                      Piezas de pantalla: Btn, Input, Select, Tabs, Modal, Toast y otras
    avatar/                  La mascota y el motor que la anima
    chat/                    Ventana, burbujas, campo de texto y acciones del chat
    admin/                   Formularios, detalle de trámite y gráficos del panel
    menu/                    Menú lateral, encabezado, pies y diálogos del menú
    descargas/               Tarjeta de documento de /descargas
  navegacion/                Opciones del menú lateral
  hooks/                     useChat, usePermisos, useTramites, useMetricas, useCuentas y otros
  servicios/                 Conexión con el servidor, usuario, almacenamiento y vibración
  estado/                    Sesión, conversación del chat y ajustes de accesibilidad
  utilidades/                Fechas, tamaño de archivo, iniciales, contraseñas y trámites
  constantes/                Permisos, sugerencias del chat y tono de cada estado
  tipos/                     Tipos del chat
  tema/theme.ts              Colores, letras, espacios y radios
```

### Quién entra adónde

| Zona | Quién | Qué pasa si no corresponde |
| --- | --- | --- |
| `(ciudadano)` | Cualquiera | — |
| `login` | Sin sesión | Con sesión redirige: personal al panel, el resto al chat |
| `admin` | Personal (Superadmin o Administrador) | Sin sesión redirige a `/login`; con una cuenta de Ciudadano muestra "Acceso restringido" con la opción de cerrar sesión |
| Cada pantalla de `admin` | Según el permiso del rol | La pantalla no existe para quien no tiene permiso |

## Convenciones

- Solo van rutas en `src/app`. Un componente en esa carpeta se convertiría en una ruta, por ejemplo `Boton.tsx` pasaría a ser `/Boton`.
- Cada ruta de `src/app` exporta su pantalla de `src/pages` y el `ErrorBoundary`, por ejemplo `export { default } from "@/pages/admin/UsuariosPantalla"`.
- Cada archivo tiene un componente con export nombrado. Las pantallas de `src/pages` son la excepción y llevan `export default`, porque Expo Router lo exige.
- Los imports usan `@/`, por ejemplo `@/componentes/ui/Btn`. Dentro de la misma carpeta se usa `./`.
- El código no lleva comentarios.
- Los permisos se deciden en el layout y no en cada pantalla. `src/app/admin/_layout.tsx` decide qué pantallas existen para cada rol, con los permisos de `src/constantes/permisos.ts`.
- Las dependencias se instalan con `npx expo install` y no con `npm install`. Así la versión coincide con la de Expo Go.

## Diseño

Neutros sin tinte y un solo azul. Figtree en cuatro pesos (400, 500, 600 y 700) e IBM Plex Mono para números y fechas. Con la opción de letra más legible se usa Atkinson Hyperlegible Next. Base de 4 pt, margen lateral de 20. Los valores están en `src/tema/theme.ts`; los componentes no escriben colores a mano.

## Verificación

```bash
npm run lint
npm run typecheck
```
