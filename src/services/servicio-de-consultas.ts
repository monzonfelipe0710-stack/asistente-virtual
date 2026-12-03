import type { MensajeChat, RespuestaChat } from "@/types/api";

export interface ServicioDeConsultas {
  consultarChat(mensajes: MensajeChat[], senal?: AbortSignal): Promise<RespuestaChat>;
  calificarConsulta(
    consultaId: number,
    calificacion: 0 | 1,
    opciones?: { motivo?: string; token?: string | null }
  ): Promise<{ consultaId: number; calificacion: 0 | 1 }>;
}
