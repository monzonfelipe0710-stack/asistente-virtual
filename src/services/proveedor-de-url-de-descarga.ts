export interface ProveedorDeUrlDeDescarga {
  pedirUrlDeDescarga(tramiteId: number, documentoId: number): Promise<{ url: string }>;
}
