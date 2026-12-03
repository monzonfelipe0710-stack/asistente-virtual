import type { FiltrosDeCalificaciones, ReporteDeCalificacionesApi } from "@/types/api";

export interface ConsultorDeCalificaciones {
  pedirCalificaciones(filtros: FiltrosDeCalificaciones): Promise<ReporteDeCalificacionesApi>;
}
