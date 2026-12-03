// Cambio de contraseña obligatorio: login con debeCambiarPassword o 403 PASSWORD_CHANGE_REQUIRED.
export const RUTA_CAMBIO_PASSWORD = "/cambiar-password";
export const CODIGO_CAMBIO_PASSWORD = "PASSWORD_CHANGE_REQUIRED";

export function requiereCambioPassword(error) {
  return error?.response?.status === 403 && error?.response?.data?.codigo === CODIGO_CAMBIO_PASSWORD;
}

export function inicioSegunRol(rol) {
  return rol === "SUPERUSUARIO" || rol === "ADMINISTRADOR" ? "/admin" : "/";
}

/** Ruta a la que hay que mandar a la persona, o null si puede quedarse donde está. */
export function redireccionPorCambioPassword({ usuario, pathname }) {
  const pendiente = Boolean(usuario?.debeCambiarPassword);
  if (pendiente) return pathname === RUTA_CAMBIO_PASSWORD ? null : RUTA_CAMBIO_PASSWORD;
  if (pathname !== RUTA_CAMBIO_PASSWORD) return null;
  return usuario ? inicioSegunRol(usuario.rol) : "/login";
}

/** Destino después del login: el cambio pendiente manda sobre la página de origen. */
export function destinoTrasLogin(usuario, desde = "/") {
  return usuario?.debeCambiarPassword ? RUTA_CAMBIO_PASSWORD : desde || "/";
}

/**
 * Lo que hace el interceptor de respuestas con un error: 401 cierra sesión, el 403 del cambio
 * pendiente lleva a la pantalla de cambio. `skipAuthHandler` saltea los dos.
 */
export function manejarErrorHttp(error, { alNoAutorizado, alCambioPendiente } = {}) {
  if (error?.config?.skipAuthHandler) return;
  if (error?.response?.status === 401) alNoAutorizado?.();
  else if (requiereCambioPassword(error)) alCambioPendiente?.();
}
