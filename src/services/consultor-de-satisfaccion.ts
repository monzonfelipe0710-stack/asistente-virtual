import type { FiltrosDeMetricas, QuejasPorTramiteApi, SatisfaccionApi } from "@/types/api";

export interface ConsultorDeSatisfaccion {
  pedirSatisfaccion(filtros: FiltrosDeMetricas): Promise<SatisfaccionApi | QuejasPorTramiteApi>;
}
