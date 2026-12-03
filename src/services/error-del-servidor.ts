export class ErrorDelServidor extends Error {
  constructor(mensaje: string, readonly status: number) {
    super(mensaje);
  }
}
