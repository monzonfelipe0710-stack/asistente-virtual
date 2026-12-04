import type { Dispatch, SetStateAction } from "react";

import { apiDeDocumentos } from "@/services/composicion";
import type { EliminadorDeDocumentos } from "@/services/eliminador-de-documentos";
import type { DocumentoApi } from "@/types/api";
import { mensajeDeError } from "@/utils/mensaje-de-error";

export function useBorradoDeDocumentos(
  tramiteId: number,
  push: (mensaje: string) => void,
  fijarDocumentos: Dispatch<SetStateAction<DocumentoApi[]>>,
  eliminador: EliminadorDeDocumentos = apiDeDocumentos
) {
  async function borrar(doc: DocumentoApi) {
    try {
      await eliminador.eliminarDocumento(tramiteId, doc.id);
      push("Documento eliminado");
      fijarDocumentos((lista) => lista.filter((d) => d.id !== doc.id));
    } catch (e) {
      push(mensajeDeError(e, "No se pudo eliminar el documento."));
    }
  }

  return { borrar };
}
