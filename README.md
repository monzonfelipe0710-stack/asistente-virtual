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
- Cada archivo de ruta de `app` tiene el código completo de su pantalla.
- El resto de las carpetas guarda componentes, hooks, servicios, contextos, utilidades, constantes y tipos.
- Los nombres de archivo van en minúsculas y con guiones, por ejemplo `boton-volver.tsx` y `use-chat.ts`.

```
src/
  app/                       Rutas, layouts y el código de cada pantalla
    _layout.tsx              Raíz: fuentes, sesión, avisos y la lista de pantallas
    +not-found.tsx           Dirección que no existe
    +html.tsx                HTML base de la versión web
    login.tsx                /login
    recuperar.tsx            /recuperar
    restablecer.tsx          /restablecer
    cambiar-password.tsx     /cambiar-password
    perfil.tsx               /perfil
    (ciudadano)/             Grupo con menú lateral, no aparece en la dirección
      _layout.tsx            Menú lateral del ciudadano
      index.tsx              /            El chat
      chats.tsx              /chats
      descargas.tsx          /descargas
    admin/
      _layout.tsx            Control de entrada, menú del panel y permisos por pantalla
      index.tsx              /admin       Resumen
      solicitudes.tsx · tramites.tsx · usuarios.tsx · calificaciones.tsx · reportes.tsx
  components/
    ui/                      Piezas de pantalla: Btn, Input, Select, Tabs, Modal, Toast y otras
    avatar/                  La mascota y el motor que la anima
    chat/                    Ventana, burbujas, campo de texto y acciones del chat
    admin/                   Formularios, detalle de trámite y gráficos del panel
    menu/                    Menú lateral, encabezado, pies y diálogos del menú
    descargas/               Tarjeta de documento de /descargas
  hooks/                     Un hook por archivo: datos de pantallas, sesión, chats, ajustes, colores y portapapeles
  services/                  Servidor, almacenamiento, vibración, portapapeles, ajustes y esquema de color
    api/                     Una clase por recurso del servidor
  context/                   Estado de React de la sesión y de los chats
  utils/                     Observer, validaciones, fechas, mensajes del chat y otras funciones puras
  constants/                 Tema, paletas, accesibilidad, permisos, claves de almacenamiento y menú lateral
  types/                     Tipos de la API, la sesión, el chat y las interfaces estrechas
```

### Capas

Cada carpeta solo importa de las que están antes en esta lista.

```
constants y types  ->  utils  ->  services  ->  hooks  ->  context  ->  components  ->  app
```

## Patrones y principios

Se usan solo cuatro patrones de diseño: Singleton, Factory Method, Observer y Adaptador.

- Singleton: `ClienteHttp`, `AjustesDeAccesibilidad` y `EsquemaDeColor`. Cada uno guarda un estado único para toda la app y se obtiene con `obtenerInstancia()`.
- Observer: `Sujeto` y `Observador` están en `src/utils`. Los tres singleton avisan de sus cambios. Los hooks `useAjustes` y `useColors` y el `AuthProvider` los observan.
- Adaptador: `AdaptadorDeAsyncStorage`, `AdaptadorDeHaptics` y `AdaptadorDePortapapeles` convierten una librería externa en las interfaces `Almacenamiento`, `Vibrador` y `Portapapeles`.
- Factory Method: `FabricaDePartesDeArchivo` crea la parte web o la nativa según la plataforma al subir un documento.

Los principios SOLID se aplican así.

- SRP: hay una clase de API por recurso. `ServicioDeSesion` reúne las reglas de la sesión. Los repositorios de ajustes, sesión y conversaciones solo guardan y leen. Los contextos de React solo tienen estado.
- OCP: un recurso nuevo del servidor es una clase nueva en `services/api`. Una paleta nueva es una entrada nueva en `PALETAS`.
- LSP: las implementaciones de `Almacenamiento`, `Vibrador`, `Portapapeles`, `ParteDeArchivo` y `Transporte` se pueden cambiar entre sí. Las subclases de `Sujeto` no cambian su contrato.
- ISP: `Transporte`, `SesionHttp` y `PreferenciaDeVibracion` son interfaces pequeñas. Los hooks `useSesionActual`, `useAccionesDeAcceso`, `useRecuperacionDeClave` y los de `use-conversaciones.ts` entregan solo lo que cada pantalla usa.
- DIP: las clases reciben interfaces por el constructor. Las clases concretas se enlazan en `services/composicion.ts`, `services/storage.ts` y `services/haptica.ts`, y en los valores por defecto de `useChat` y `useSugerenciaDescartada`.

### Quién entra adónde

| Zona | Quién | Qué pasa si no corresponde |
| --- | --- | --- |
| `(ciudadano)` | Cualquiera | — |
| `login` | Sin sesión | Con sesión redirige: personal al panel, el resto al chat |
| `admin` | Personal (Superadmin o Administrador) | Sin sesión redirige a `/login`; con una cuenta de Ciudadano muestra "Acceso restringido" con la opción de cerrar sesión |
| Cada pantalla de `admin` | Según el permiso del rol | La pantalla no existe para quien no tiene permiso |

## Convenciones

- Solo van rutas en `src/app`. Un componente en esa carpeta se convertiría en una ruta, por ejemplo `boton.tsx` pasaría a ser `/boton`.
- Cada ruta de `src/app` tiene el código de su pantalla y exporta el `ErrorBoundary` con `export { ErrorBoundary } from "@/components/ui/pantalla-con-error"`. La excepción es `+not-found.tsx`.
- Cada archivo tiene un componente con export nombrado. Los archivos de `src/app` son la excepción y llevan `export default`, porque Expo Router lo exige.
- Los imports usan `@/`, por ejemplo `@/components/ui/btn`. Dentro de la misma carpeta se usa `./`.
- El código no lleva comentarios.
- Los permisos se deciden en el layout y no en cada pantalla. `src/app/admin/_layout.tsx` decide qué pantallas existen para cada rol, con los permisos de `src/constants/permisos.ts`.
- Las dependencias se instalan con `npx expo install` y no con `npm install`. Así la versión coincide con la de Expo Go.

## Diseño

Neutros sin tinte y un solo azul. Figtree en cuatro pesos (400, 500, 600 y 700) e IBM Plex Mono para números y fechas. Con la opción de letra más legible se usa Atkinson Hyperlegible Next. Base de 4 pt, margen lateral de 20. Los valores están en `src/constants/theme.ts`; los componentes no escriben colores a mano.

## Verificación

```bash
npm run lint
npm run typecheck
```
