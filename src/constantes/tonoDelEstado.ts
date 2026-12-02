import type { Tone } from "@/componentes/ui/Badge";

export const TONO_DEL_ESTADO: Record<string, Tone> = {
  Activo: "ok",
  Pendiente: "warn",
  Rechazado: "bad",
  Suspendido: "bad",
};
