import { CLAVE_SESION } from "@/constants/claves-de-almacenamiento";
import type { SesionGuardada } from "@/types/auth";
import type { Almacenamiento } from "./almacenamiento";

export class RepositorioDeSesion {
  constructor(private almacenamiento: Almacenamiento) {}

  leer(): Promise<SesionGuardada | null> {
    return this.almacenamiento.leer<SesionGuardada | null>(CLAVE_SESION, null);
  }

  guardar(sesion: SesionGuardada): Promise<boolean> {
    return this.almacenamiento.escribir(CLAVE_SESION, sesion);
  }

  borrar(): Promise<boolean> {
    return this.almacenamiento.escribir(CLAVE_SESION, null);
  }
}
