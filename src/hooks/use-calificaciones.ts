import { useEffect, useState } from "react";

import { POR_PAGINA } from "@/constants/calificaciones";
import type { ConsultorDeCalificaciones } from "@/services/consultor-de-calificaciones";
import type { ConsultorDeSatisfaccion } from "@/services/consultor-de-satisfaccion";
import { apiDeConsultas, apiDeMetricas } from "@/services/composicion";
import type {
  FiltrosDeCalificaciones,
  FiltrosDeMetricas,
  QuejasPorTramiteApi,
  ReporteDeCalificacionesApi,
} from "@/types/api";
import type { Pedido } from "@/types/calificaciones";
import { esReporteValido } from "@/utils/calificaciones";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { esQuejasPorTramite } from "@/utils/metricas";

export function useCalificaciones(
  esSuper: boolean,
  consultas: ConsultorDeCalificaciones = apiDeConsultas,
  metricas: ConsultorDeSatisfaccion = apiDeMetricas
) {
  const [pedido, setPedido] = useState<Pedido>({
    desde: "",
    hasta: "",
    tramiteId: null,
    calificacion: null,
    page: 1,
    version: 0,
  });
  const [reporte, setReporte] = useState<ReporteDeCalificacionesApi | null>(null);
  const [quejas, setQuejas] = useState<QuejasPorTramiteApi["porTramite"]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    const filtros: FiltrosDeCalificaciones = { page: pedido.page, limit: POR_PAGINA };
    if (pedido.desde) filtros.desde = pedido.desde;
    if (pedido.hasta) filtros.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtros.tramiteId = pedido.tramiteId;
    if (pedido.calificacion !== null) filtros.calificacion = pedido.calificacion;

    const filtrosDeQuejas: FiltrosDeMetricas = {};
    if (pedido.desde) filtrosDeQuejas.desde = pedido.desde;
    if (pedido.hasta) filtrosDeQuejas.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtrosDeQuejas.tramiteId = pedido.tramiteId;
    const pedidoDeQuejas = esSuper ? Promise.resolve(null) : metricas.pedirSatisfaccion(filtrosDeQuejas);

    Promise.all([consultas.pedirCalificaciones(filtros), pedidoDeQuejas])
      .then(([datos, datosDeQuejas]) => {
        if (!activo) return;
        setQuejas(esQuejasPorTramite(datosDeQuejas) ? datosDeQuejas.porTramite : []);
        if (!esReporteValido(datos)) {
          setReporte(null);
          setError("El servidor devolvió un formato inesperado para las calificaciones.");
          return;
        }
        setReporte(datos);
        setError("");
      })
      .catch((e) => {
        if (!activo) return;
        setReporte(null);
        setError(mensajeDeError(e, "No se pudieron cargar las calificaciones."));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [pedido, esSuper, consultas, metricas]);

  function pedirDeNuevo(cambios: Partial<Pedido>) {
    setCargando(true);
    setPedido((anterior) => ({ ...anterior, ...cambios }));
  }

  return { pedido, reporte, quejas, cargando, error, pedirDeNuevo };
}
