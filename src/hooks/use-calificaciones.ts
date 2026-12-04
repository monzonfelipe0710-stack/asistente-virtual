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
  const [cargandoCalificaciones, setCargandoCalificaciones] = useState(true);
  const [claveDeQuejasCargadas, setClaveDeQuejasCargadas] = useState("");
  const [errorDeCalificaciones, setErrorDeCalificaciones] = useState("");
  const [errorDeQuejas, setErrorDeQuejas] = useState("");
  const [intentoDeQuejas, setIntentoDeQuejas] = useState(0);
  const claveDeQuejas = [pedido.desde, pedido.hasta, pedido.tramiteId, pedido.version, intentoDeQuejas].join("|");

  useEffect(() => {
    let activo = true;
    const filtros: FiltrosDeCalificaciones = { page: pedido.page, limit: POR_PAGINA };
    if (pedido.desde) filtros.desde = pedido.desde;
    if (pedido.hasta) filtros.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtros.tramiteId = pedido.tramiteId;
    if (pedido.calificacion !== null) filtros.calificacion = pedido.calificacion;

    consultas
      .pedirCalificaciones(filtros)
      .then((datos) => {
        if (!activo) return;
        if (!esReporteValido(datos)) {
          setReporte(null);
          setErrorDeCalificaciones("El servidor devolvió un formato inesperado para las calificaciones.");
          return;
        }
        setReporte(datos);
        setErrorDeCalificaciones("");
      })
      .catch((e) => {
        if (!activo) return;
        setReporte(null);
        setErrorDeCalificaciones(mensajeDeError(e, "No se pudieron cargar las calificaciones."));
      })
      .finally(() => {
        if (activo) setCargandoCalificaciones(false);
      });

    return () => {
      activo = false;
    };
  }, [pedido, esSuper, consultas]);

  useEffect(() => {
    if (esSuper) return;

    let activo = true;
    const filtrosDeQuejas: FiltrosDeMetricas = {};
    if (pedido.desde) filtrosDeQuejas.desde = pedido.desde;
    if (pedido.hasta) filtrosDeQuejas.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtrosDeQuejas.tramiteId = pedido.tramiteId;

    metricas
      .pedirSatisfaccion(filtrosDeQuejas)
      .then((datosDeQuejas) => {
        if (!activo) return;
        setQuejas(esQuejasPorTramite(datosDeQuejas) ? datosDeQuejas.porTramite : []);
        setErrorDeQuejas("");
      })
      .catch((e) => {
        if (!activo) return;
        setErrorDeQuejas(mensajeDeError(e, "No se pudieron cargar las calificaciones."));
      })
      .finally(() => {
        if (activo) setClaveDeQuejasCargadas(claveDeQuejas);
      });

    return () => {
      activo = false;
    };
  }, [claveDeQuejas, pedido.desde, pedido.hasta, pedido.tramiteId, pedido.version, esSuper, metricas]);

  function pedirDeNuevo(cambios: Partial<Pedido>) {
    if (Object.keys(cambios).some((clave) => clave !== "page")) {
      setIntentoDeQuejas((numero) => numero + 1);
    }
    setCargandoCalificaciones(true);
    setPedido((anterior) => ({ ...anterior, ...cambios }));
  }

  const cargandoQuejas = !esSuper && claveDeQuejasCargadas !== claveDeQuejas;
  const cargando = cargandoCalificaciones || cargandoQuejas;
  let errorVisibleDeQuejas = "";
  if (!esSuper) errorVisibleDeQuejas = errorDeQuejas;
  const error = errorDeCalificaciones || errorVisibleDeQuejas;
  let reporteVisible = reporte;
  if (errorVisibleDeQuejas !== "") reporteVisible = null;
  let quejasVisibles = quejas;
  if (esSuper) quejasVisibles = [];

  return { pedido, reporte: reporteVisible, quejas: quejasVisibles, cargando, error, pedirDeNuevo };
}
