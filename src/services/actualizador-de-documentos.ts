import type { ArchivoElegido, DocumentoApi } from "@/types/api";

export interface ActualizadorDeDocumentos {
  actualizarDocumento(
    tramiteId: number,
    documentoId: number,
    cambios: { nombre?: string; urlExterna?: string; archivo?: ArchivoElegido }
  ): Promise<DocumentoApi>;
}
