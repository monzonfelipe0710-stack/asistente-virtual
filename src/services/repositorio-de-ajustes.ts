import { CLAVE_AJUSTES } from "@/constants/claves-de-almacenamiento";
import type { Ajustes } from "@/constants/accesibilidad";
import type { Almacenamiento } from "./almacenamiento";

export interface PersistenciaDeAjustes {
  leer(): Promise<Partial<Ajustes>>;
  guardar(ajustes: Ajustes): Promise<boolean>;
}

export class RepositorioDeAjustes implements PersistenciaDeAjustes {
  constructor(private almacenamiento: Almacenamiento) {}

  leer(): Promise<Partial<Ajustes>> {
    return this.almacenamiento.leer<Partial<Ajustes>>(CLAVE_AJUSTES, {});
  }

  guardar(ajustes: Ajustes): Promise<boolean> {
    return this.almacenamiento.escribir(CLAVE_AJUSTES, ajustes);
  }
}
