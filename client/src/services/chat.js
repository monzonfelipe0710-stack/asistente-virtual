import { api } from "../lib/api";

/** POST /api/chat — público, solo JSON. Admite pregunta simple o historial conversacional. */
export async function preguntar(pregunta, mensajes = null) {
  const payload = Array.isArray(mensajes) && mensajes.length
    ? { mensajes }
    : { pregunta };

  const { data } = await api.post("/api/chat", payload, {
    skipAuthHandler: true,
  });
  return data;
}

/** GET /api/chat/checklist/:tramiteId — requisitos y datos para preparar la presentación. */
export async function obtenerChecklist(tramiteId) {
  const { data } = await api.get(`/api/chat/checklist/${tramiteId}`);
  return data;
}
