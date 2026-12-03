import type { ArchivoElegido } from "@/types/api";
import type { ParteDeArchivo } from "./parte-de-archivo";

export class ParteDeArchivoWeb implements ParteDeArchivo {
  constructor(private readonly archivo: ArchivoElegido) {}

  async agregarA(formulario: FormData): Promise<void> {
    const respuesta = await fetch(this.archivo.uri);
    const contenido = await respuesta.blob();
    formulario.append("archivo", contenido, this.archivo.name);
  }
}
