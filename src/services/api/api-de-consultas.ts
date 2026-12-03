import type { Transporte } from "@/services/transporte";
import type {
  ConsultaPropiaApi,
  FiltrosDeCalificaciones,
  MensajeChat,
  ReporteDeCalificacionesApi,
  RespuestaChat,
} from "@/types/api";
import { armarTextoDeConsulta } from "@/utils/consulta-url";

export class ApiDeConsultas {
  constructor(private readonly transporte: Transporte) {}

  consultarChat(mensajes: MensajeChat[], senal?: AbortSignal) {
    return this.transporte.pedir<RespuestaChat>("/chat", { metodo: "POST", cuerpo: { mensajes }, senal });
  }

  calificarConsulta(
    consultaId: number,
    calificacion: 0 | 1,
    { motivo, token }: { motivo?: string; token?: string | null } = {}
  ) {
    return this.transporte.pedir<{ consultaId: number; calificacion: 0 | 1 }>(
      `/consultas/${consultaId}/calificar`,
      {
        metodo: "PATCH",
        cuerpo: { calificacion, motivo: motivo || null, token: token ?? undefined },
      }
    );
  }

  pedirMisConsultas() {
    return this.transporte.pedir<ConsultaPropiaApi[]>("/consultas/mias");
  }

  pedirCalificaciones(filtros: FiltrosDeCalificaciones) {
    const texto = armarTextoDeConsulta({
      desde: filtros.desde,
      hasta: filtros.hasta,
      tramiteId: filtros.tramiteId,
      calificacion: filtros.calificacion,
      page: filtros.page,
      limit: filtros.limit,
    });
    return this.transporte.pedir<ReporteDeCalificacionesApi>(`/consultas/calificaciones?${texto}`);
  }
}
