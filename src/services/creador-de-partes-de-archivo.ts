import type { ArchivoElegido } from "@/types/api";
import type { ParteDeArchivo } from "./parte-de-archivo";

export interface CreadorDePartesDeArchivo {
  crearParte(plataforma: string, archivo: ArchivoElegido): ParteDeArchivo;
}
