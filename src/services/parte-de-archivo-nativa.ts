import type { ArchivoElegido } from "@/types/api";
import type { ParteDeArchivo } from "./parte-de-archivo";

export class ParteDeArchivoNativa implements ParteDeArchivo {
  constructor(private readonly archivo: ArchivoElegido) {}

  async agregarA(formulario: FormData): Promise<void> {
    formulario.append("archivo", {
      uri: this.archivo.uri,
      name: this.archivo.name,
      type: this.archivo.mimeType,
    } as unknown as Blob);
  }
}
