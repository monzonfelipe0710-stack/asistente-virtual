import type { ArchivoElegido } from "@/types/api";
import type { CreadorDePartesDeArchivo } from "./creador-de-partes-de-archivo";
import type { ParteDeArchivo } from "./parte-de-archivo";
import { ParteDeArchivoNativa } from "./parte-de-archivo-nativa";
import { ParteDeArchivoWeb } from "./parte-de-archivo-web";

export class FabricaDePartesDeArchivo implements CreadorDePartesDeArchivo {
  crearParte(plataforma: string, archivo: ArchivoElegido): ParteDeArchivo {
    if (plataforma === "web") {
      return new ParteDeArchivoWeb(archivo);
    }
    return new ParteDeArchivoNativa(archivo);
  }
}
