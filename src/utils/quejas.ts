import type { Queja } from "@/types/calificaciones";

export function textosDeMotivos(queja: Queja) {
  const textos: string[] = [];
  for (const motivo of queja.porMotivo) {
    if (Number(motivo.cantidad) > 0) {
      textos.push(`${motivo.motivo}: ${motivo.cantidad}`);
    }
  }
  if (queja.sinMotivo > 0) {
    textos.push(`Sin motivo: ${queja.sinMotivo}`);
  }
  return textos;
}
