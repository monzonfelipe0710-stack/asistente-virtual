const esHttp = (url) => /^https?:\/\//i.test(String(url ?? ""));

/** Cómo abrir un documento del panel: enlace externo, ruta pública (publicado) o autenticada (borrador). */
export function destinoDescarga(documento, { publicado }) {
  if (documento?.urlExterna) {
    return esHttp(documento.urlExterna) ? { tipo: "externo", url: documento.urlExterna } : { tipo: "invalido" };
  }
  return { tipo: publicado ? "publica" : "autenticada" };
}

/**
 * Abre el documento en otra pestaña. Para la ruta autenticada la pestaña se abre antes de pedir
 * la URL, para que el bloqueador de ventanas no la frene.
 */
export async function abrirDocumento({ tramiteId, documento, publicado }, { urlPublica, urlAutenticada, ventana = window }) {
  const destino = destinoDescarga(documento, { publicado });
  if (destino.tipo === "invalido") throw new Error("El enlace del documento no es válido.");
  if (destino.tipo === "externo") return void ventana.open(destino.url, "_blank", "noopener");
  if (destino.tipo === "publica") return void ventana.open(urlPublica(documento.id), "_blank", "noopener");

  const nueva = ventana.open("", "_blank");
  if (!nueva) throw new Error("El navegador bloqueó la ventana. Permití las ventanas emergentes para descargar.");
  try {
    const url = await urlAutenticada(tramiteId, documento.id);
    if (!esHttp(url)) throw new Error("No se pudo obtener el documento.");
    nueva.opener = null;
    nueva.location.href = url;
  } catch (error) {
    nueva.close();
    throw error;
  }
}
