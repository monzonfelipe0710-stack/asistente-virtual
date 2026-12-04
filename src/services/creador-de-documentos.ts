import type { ArchivoElegido, DocumentoApi } from "@/types/api";

export interface CreadorDeDocumentos {
  subirDocumento(tramiteId: number, archivo: ArchivoElegido, nombre?: string): Promise<DocumentoApi>;
  crearEnlace(tramiteId: number, nombre: string, urlExterna: string): Promise<DocumentoApi>;
}
