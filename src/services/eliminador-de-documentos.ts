export interface EliminadorDeDocumentos {
  eliminarDocumento(tramiteId: number, documentoId: number): Promise<null>;
}
