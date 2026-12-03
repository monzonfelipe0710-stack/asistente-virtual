import { api } from "../lib/api";

export async function listar() {
  const { data } = await api.get("/api/mesas");
  return data;
}

export async function obtener(id) {
  const { data } = await api.get(`/api/mesas/${id}`);
  return data;
}

export async function crear(payload) {
  const { data } = await api.post("/api/mesas", payload);
  return data;
}

export async function actualizar(id, payload) {
  const { data } = await api.patch(`/api/mesas/${id}`, payload);
  return data;
}

export async function eliminar(id) {
  const { data } = await api.delete(`/api/mesas/${id}`);
  return data;
}
