// Historial para POST /api/chat: { rol, texto, tipo? }, con los topes del backend (config/chat.js).
export const LIMITES_HISTORIAL = { mensajes: 20, usuario: 500, asistente: 6000 };

const TIPOS = new Set(["respuesta", "aclaracion", "conversacion"]);

/** `tipo` de POST /api/chat o `tipoRespuesta` del evento `fin` del stream; null si no es válido. */
export function tipoDeRespuesta(data) {
  const tipo = data?.tipo === "fin" ? data?.tipoRespuesta : data?.tipo;
  return TIPOS.has(tipo) ? tipo : null;
}

function aMensaje(message, limites) {
  const texto = String(message?.text ?? "").trim();
  if (!texto) return null;
  if (message.type === "user" && !message.localWizardPrompt) {
    return { rol: "usuario", texto: texto.slice(0, limites.usuario) };
  }
  // Solo las respuestas del servidor: el backend cuenta como aclaración a todo mensaje del
  // asistente sin tipo, así que los mensajes locales (errores, wizard, saludos) no van.
  if (message.type === "bot" && TIPOS.has(message.tipo)) {
    return { rol: "asistente", texto: texto.slice(0, limites.asistente), tipo: message.tipo };
  }
  return null;
}

/**
 * Arma `mensajes` con los del hilo y la pregunta actual al final. `idActual` excluye el mensaje
 * de la pregunta si ya está en el estado, para no mandarlo dos veces.
 */
export function construirHistorial(mensajes, { textoActual, idActual = null, limites = LIMITES_HISTORIAL } = {}) {
  const actual = String(textoActual ?? "").trim().slice(0, limites.usuario);
  if (!actual) return [];
  const previos = (Array.isArray(mensajes) ? mensajes : [])
    .filter((message) => idActual == null || message?.id !== idActual)
    .map((message) => aMensaje(message, limites))
    .filter(Boolean);
  return [...previos, { rol: "usuario", texto: actual }].slice(-limites.mensajes);
}
