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
