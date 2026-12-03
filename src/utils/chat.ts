import type { ChatMessage } from "@/types/chat";

export function puedeCalificar(mensaje: ChatMessage, haySesion: boolean): boolean {
  return Boolean(mensaje.consultaId) && (Boolean(mensaje.calificarToken) || haySesion);
}
