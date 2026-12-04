import type { Observador } from "@/utils/observador";

export interface SesionHttp {
  fijarToken(token: string | null): void;
}

export interface ObservableDeSesion {
  agregarObservador(observador: Observador<void>): void;
  eliminarObservador(observador: Observador<void>): void;
}
