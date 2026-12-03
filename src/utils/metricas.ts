import type { QuejasPorTramiteApi, SatisfaccionApi } from "@/types/api";

export function esQuejasPorTramite(datos: SatisfaccionApi | QuejasPorTramiteApi | null): datos is QuejasPorTramiteApi {
  if (!datos) {
    return false;
  }
  return !("total" in datos);
}
