export interface PartesDeConsulta {
  desde?: string;
  hasta?: string;
  tramiteId?: number;
  calificacion?: number;
  page?: number;
  limit?: number;
}

export function armarTextoDeConsulta(partes: PartesDeConsulta): string {
  const textos: string[] = [];
  if (partes.desde) textos.push(`desde=${encodeURIComponent(partes.desde)}`);
  if (partes.hasta) textos.push(`hasta=${encodeURIComponent(partes.hasta)}`);
  if (partes.tramiteId !== undefined) textos.push(`tramiteId=${partes.tramiteId}`);
  if (partes.calificacion !== undefined) textos.push(`calificacion=${partes.calificacion}`);
  if (partes.page !== undefined) textos.push(`page=${partes.page}`);
  if (partes.limit !== undefined) textos.push(`limit=${partes.limit}`);
  return textos.join("&");
}
