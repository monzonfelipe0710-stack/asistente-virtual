import { POR_PAGINA, TODOS_LOS_TRAMITES } from "@/constants/calificaciones";
import type { CalificacionApi, ReporteDeCalificacionesApi } from "@/types/api";
import type {
  FilaDeDesglose,
  OpinionVista,
  Pedido,
  ResumenDelReporte,
  ValoresDeFiltro,
} from "@/types/calificaciones";
import { formatDateTime } from "@/utils/date";
import { esFechaValida } from "@/utils/fecha-de-filtro";

export function esReporteValido(datos: ReporteDeCalificacionesApi | null | undefined): datos is ReporteDeCalificacionesApi {
  return !(
    !datos?.resumen ||
    !Array.isArray(datos.items) ||
    !Array.isArray(datos.resumen.porMotivo) ||
    !Array.isArray(datos.resumen.porTopico)
  );
}

export function resumirReporte(reporte: ReporteDeCalificacionesApi | null): ResumenDelReporte {
  const resumen = reporte?.resumen;
  let total = 0;
  if (reporte) {
    const totalDelServidor = Number(reporte.total ?? reporte.resumen.total);
    if (!Number.isNaN(totalDelServidor)) total = totalDelServidor;
  }
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const motivos: FilaDeDesglose[] = [];
  const topicos: FilaDeDesglose[] = [];
  if (resumen) {
    for (const fila of resumen.porMotivo) {
      motivos.push({ nombre: fila.motivo, cantidad: Number(fila.cantidad) || 0 });
    }
    motivos.push({ nombre: "Sin motivo", cantidad: resumen.sinMotivo || 0 });
    for (const fila of resumen.porTopico) {
      topicos.push({ nombre: fila.topico, cantidad: Number(fila.cantidad) || 0 });
    }
  }

  let satisfaccion = "Sin datos";
  if (resumen && typeof resumen.satisfaccion === "number" && Number.isFinite(resumen.satisfaccion)) {
    satisfaccion = `${resumen.satisfaccion.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;
  }

  return { total, paginas, motivos, topicos, satisfaccion };
}

export function validarFiltros(desde: string, hasta: string) {
  const desdeLimpio = desde.trim();
  const hastaLimpio = hasta.trim();
  if ((desdeLimpio && !esFechaValida(desdeLimpio)) || (hastaLimpio && !esFechaValida(hastaLimpio))) {
    return "Escribí una fecha real con año, mes y día, por ejemplo 2026-11-04.";
  }
  if (desdeLimpio && hastaLimpio && desdeLimpio > hastaLimpio) {
    return "La fecha “desde” no puede ser posterior a “hasta”.";
  }
  return "";
}

export function armarPedido(
  valores: ValoresDeFiltro,
  tramites: { id: number; nombre: string }[]
): Omit<Pedido, "version"> {
  let tramiteId: number | null = null;
  if (valores.tramite !== TODOS_LOS_TRAMITES) {
    const elegido = tramites.find((t) => t.nombre === valores.tramite);
    if (elegido) tramiteId = elegido.id;
  }

  let valor: number | null = null;
  if (valores.calificacion === "Útil") valor = 1;
  if (valores.calificacion === "No útil") valor = 0;

  return { desde: valores.desde.trim(), hasta: valores.hasta.trim(), tramiteId, calificacion: valor, page: 1 };
}

export function armarOpinion(item: CalificacionApi, esSuper: boolean): OpinionVista {
  let fecha = "Fecha no disponible";
  if (item.fecha) fecha = formatDateTime(new Date(item.fecha));

  let titulo = "";
  if (esSuper) titulo = item.textoConsulta || "Consulta sin texto";
  else titulo = item.tramite?.nombre ?? "Trámite sin nombre";

  const muestraTramiteId = esSuper && item.tramiteId !== null && item.tramiteId !== undefined;
  let tramiteId: number | null = null;
  if (muestraTramiteId) tramiteId = item.tramiteId ?? null;

  return {
    id: item.id,
    fecha,
    titulo,
    esUtil: item.calificacion === 1,
    respuesta: item.respuesta || "",
    motivo: item.motivoCalificacion || "",
    topico: item.topico || "",
    tramiteId,
  };
}
