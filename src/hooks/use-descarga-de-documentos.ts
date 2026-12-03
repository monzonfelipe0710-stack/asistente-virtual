import { Linking } from "react-native";

import { apiDeDocumentos } from "@/services/composicion";
import type { ProveedorDeUrlDeDescarga } from "@/services/proveedor-de-url-de-descarga";
import type { DocumentoApi } from "@/types/api";
import { mensajeDeError } from "@/utils/mensaje-de-error";

export function useDescargaDeDocumentos(
  tramiteId: number,
  push: (mensaje: string) => void,
  proveedor: ProveedorDeUrlDeDescarga = apiDeDocumentos
) {
  async function descargar(doc: DocumentoApi) {
    try {
      const { url } = await proveedor.pedirUrlDeDescarga(tramiteId, doc.id);
      if (url) await Linking.openURL(url);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo descargar el documento."));
    }
  }

  return { descargar };
}
