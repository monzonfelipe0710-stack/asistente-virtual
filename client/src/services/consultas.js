import { api } from "../lib/api";

export async function misConsultas() {
  const { data } = await api.get("/api/consultas/mias");
  return data;
}

export async function resumenConsultas() {
  const { data } = await api.get("/api/consultas/resumen");
  return data;
}

export async function calificarConsulta(id, calificacion, { token = null, motivo = "" } = {}) {
  const { data } = await api.patch(`/api/consultas/${id}/calificar`, {
    calificacion,
    motivo: motivo || undefined,
    token: token || undefined,
  });
  return data;
}

export async function eliminarConsulta(id) {
  const { data } = await api.delete(`/api/consultas/${id}`);
  return data;
}

function buildParams(filtros = {}) {
  const params = { page: filtros.page || 1, limit: filtros.limit || 20 };
  if (filtros.desde) params.desde = filtros.desde;
  if (filtros.hasta) params.hasta = filtros.hasta;
  if (filtros.tramiteId) params.tramiteId = filtros.tramiteId;
  return params;
}

export async function listarCalificaciones(filtros = {}) {
  const { data } = await api.get("/api/consultas/calificaciones", {
    params: buildParams(filtros),
  });
  return data;
}

export async function resumenCalificaciones(filtros = {}) {
  const { data } = await api.get("/api/metricas/calificaciones", {
    params: buildParams(filtros),
  });
  return data;
}
