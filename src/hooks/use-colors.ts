import { useSyncExternalStore } from "react";

import { PALETAS, type ClaveDePaleta, type Palette } from "@/constants/paletas";
import { EsquemaDeColor, type Esquema } from "@/services/esquema-de-color";
import { useAltoContraste } from "./use-ajustes";

const CLAVES_DE_PALETA: Record<Esquema, { normal: ClaveDePaleta; contraste: ClaveDePaleta }> = {
  light: { normal: "claro", contraste: "claroContraste" },
  dark: { normal: "oscuro", contraste: "oscuroContraste" },
};

export function useColorScheme(): Esquema {
  const instancia = EsquemaDeColor.obtenerInstancia();
  return useSyncExternalStore(instancia.suscribir, instancia.obtener, instancia.obtener);
}

export function useColors(): Palette {
  const esquema = useColorScheme();
  const altoContraste = useAltoContraste();
  let modo: "normal" | "contraste" = "normal";
  if (altoContraste) {
    modo = "contraste";
  }
  return PALETAS[CLAVES_DE_PALETA[esquema][modo]];
}
