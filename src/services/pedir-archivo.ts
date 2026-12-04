import type { SelectorDeArchivos } from "@/services/selector-de-archivos";
import type { ArchivoConTamano } from "@/types/archivos";

export async function pedirArchivo(selector: SelectorDeArchivos): Promise<ArchivoConTamano | null> {
  const elegidos = await selector.elegir(false);
  if (elegidos === null) return null;
  return elegidos[0];
}
