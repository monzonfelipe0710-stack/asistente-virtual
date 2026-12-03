import { portapapeles } from "@/services/composicion";
import type { Portapapeles } from "@/services/portapapeles";

export function usePortapapeles(): Portapapeles {
  return portapapeles;
}
