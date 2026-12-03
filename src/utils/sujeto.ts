import { Observador } from "./observador";

export class Sujeto<T> {
  private observadores = new Set<Observador<T>>();

  agregarObservador(observador: Observador<T>): void {
    this.observadores.add(observador);
  }

  eliminarObservador(observador: Observador<T>): void {
    this.observadores.delete(observador);
  }

  protected notificarObservadores(dato: T): void {
    this.observadores.forEach((observador) => observador.actualizar(dato));
  }

  suscribir = (avisar: () => void): (() => void) => {
    const observador: Observador<T> = { actualizar: () => avisar() };
    this.agregarObservador(observador);
    return () => {
      this.eliminarObservador(observador);
    };
  };
}
