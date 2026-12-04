import type { ChatMessage, Conversacion } from "@/types/chat";

export const MAXIMO_DE_CHATS = 30;
export const LARGO_DEL_TITULO = 40;

export function nuevoId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function tituloDe(mensajes: ChatMessage[]) {
  const primeraPregunta = mensajes.find((mensaje) => mensaje.type === "user");
  if (primeraPregunta === undefined) {
    return "Chat nuevo";
  }
  const texto = primeraPregunta.text.trim();
  if (texto.length <= LARGO_DEL_TITULO) {
    return texto;
  }
  return `${texto.slice(0, LARGO_DEL_TITULO).trimEnd()}…`;
}

export function ordenar(lista: Conversacion[]) {
  const fijadas = lista.filter((conversacion) => conversacion.fijada);
  const otras = lista.filter((conversacion) => !conversacion.fijada).slice(0, MAXIMO_DE_CHATS);
  return [...fijadas, ...otras];
}

export function agregarLasQueFaltan(actuales: Conversacion[], guardadas: Conversacion[]) {
  const resultado = [...actuales];
  for (const guardada of guardadas) {
    const yaEsta = actuales.some((actual) => actual.id === guardada.id);
    if (!yaEsta) {
      resultado.push(guardada);
    }
  }
  return resultado;
}
