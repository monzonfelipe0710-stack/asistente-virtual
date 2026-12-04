export interface Observador<T> {
  actualizar(dato: T): void;
}
