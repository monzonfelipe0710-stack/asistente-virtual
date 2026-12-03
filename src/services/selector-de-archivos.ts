import type { ArchivoConTamano } from "@/types/archivos";

export interface SelectorDeArchivos {
  elegir(multiple: boolean): Promise<ArchivoConTamano[] | null>;
}
