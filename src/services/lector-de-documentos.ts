import type { DocumentoApi } from "@/types/api";

export interface LectorDeDocumentos {
  pedirDocumentos(tramiteId: number): Promise<DocumentoApi[]>;
}
