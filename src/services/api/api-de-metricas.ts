import type { Transporte } from "@/services/transporte";
import type {
  ConsultaSinRespuestaApi,
  ConsultasPorTramiteApi,
  FiltrosDeMetricas,
  QuejasPorTramiteApi,
  ResumenDeConsultasApi,
  SatisfaccionApi,
} from "@/types/api";
import { armarTextoDeConsulta } from "@/utils/consulta-url";

export class ApiDeMetricas {
  constructor(private readonly transporte: Transporte) {}

  pedirConsultasPorTramite(filtros: FiltrosDeMetricas = {}) {
    return this.transporte.pedir<ConsultasPorTramiteApi[]>(this.rutaDeMetrica("/metricas/por-tramite", filtros));
  }

  pedirResumenDeConsultas(filtros: FiltrosDeMetricas = {}) {
    return this.transporte.pedir<ResumenDeConsultasApi>(this.rutaDeMetrica("/metricas/resumen", filtros));
  }

  pedirSatisfaccion(filtros: FiltrosDeMetricas = {}) {
    return this.transporte.pedir<SatisfaccionApi | QuejasPorTramiteApi>(
      this.rutaDeMetrica("/metricas/calificaciones", filtros)
    );
  }

  pedirConsultasSinRespuesta(filtros: FiltrosDeMetricas = {}) {
    return this.transporte.pedir<ConsultaSinRespuestaApi[]>(this.rutaDeMetrica("/metricas/sin-respuesta", filtros));
  }

  private rutaDeMetrica(ruta: string, filtros: FiltrosDeMetricas) {
    const texto = armarTextoDeConsulta({
      desde: filtros.desde,
      hasta: filtros.hasta,
      tramiteId: filtros.tramiteId,
    });
    if (texto === "") return ruta;
    return `${ruta}?${texto}`;
  }
}
