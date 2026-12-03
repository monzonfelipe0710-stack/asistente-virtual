import { api } from "../lib/api";

export async function obtenerModelosChat() {
  const { data } = await api.get("/api/admin/modelos-chat");
  return data;
}

export async function cambiarModeloChat(modeloId, motivo) {
  const { data } = await api.put("/api/admin/modelos-chat/activo", { modeloId, motivo });
  return data;
}

export async function auditoriaModelosChat(limite = 50) {
  const { data } = await api.get("/api/admin/modelos-chat/auditoria", {
    params: { limite },
  });
  return data;
}
