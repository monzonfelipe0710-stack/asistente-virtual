import { api } from "../lib/api";

function buildParams(filtros = {}) {
  const params = {};
  if (filtros.desde) params.desde = filtros.desde;
  if (filtros.hasta) params.hasta = filtros.hasta;
  if (filtros.tramiteId) params.tramiteId = filtros.tramiteId;
  return params;
}

export async function resumen(filtros = {}) {
  const { data } = await api.get("/api/metricas/resumen", { params: buildParams(filtros) });
  return data;
}

export async function sinRespuesta(filtros = {}) {
  const { data } = await api.get("/api/metricas/sin-respuesta", { params: buildParams(filtros) });
  return data;
}

export async function porTramite(filtros = {}) {
  const { data } = await api.get("/api/metricas/por-tramite", { params: buildParams(filtros) });
  return data;
}

export async function calificaciones(filtros = {}) {
  const { data } = await api.get("/api/metricas/calificaciones", { params: buildParams(filtros) });
  return data;
}

export const generales = resumen;
export const consultasPorEstado = sinRespuesta;
export const consultasPorTramite = porTramite;
export const consultasSinRespuesta = sinRespuesta;
