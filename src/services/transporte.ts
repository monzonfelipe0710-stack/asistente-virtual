export interface OpcionesDePedido {
  metodo?: string;
  cuerpo?: unknown;
  senal?: AbortSignal;
}

export interface Transporte {
  pedir<T>(ruta: string, opciones?: OpcionesDePedido): Promise<T>;
}
