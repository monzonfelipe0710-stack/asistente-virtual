import { API_URL, TIMEOUT_MS } from "@/constants/api";
import { limpiarNombresEnArbol } from "@/utils/nombres";
import { armarCuerpo, armarEncabezados } from "@/utils/pedido-http";
import { Sujeto } from "@/utils/sujeto";
import { ErrorDelServidor } from "./error-del-servidor";
import type { SesionHttp } from "./sesion-http";
import type { OpcionesDePedido, Transporte } from "./transporte";

export class ClienteHttp extends Sujeto<void> implements Transporte, SesionHttp {
  private static instancia: ClienteHttp;
  private token: string | null = null;

  private constructor() {
    super();
  }

  static obtenerInstancia(): ClienteHttp {
    if (!ClienteHttp.instancia) {
      ClienteHttp.instancia = new ClienteHttp();
    }
    return ClienteHttp.instancia;
  }

  fijarToken(token: string | null): void {
    this.token = token;
  }

  async pedir<T>(ruta: string, opciones: OpcionesDePedido = {}): Promise<T> {
    const { metodo = "GET", cuerpo, senal } = opciones;
    const controlador = new AbortController();
    function cancelar() {
      controlador.abort();
    }

    if (senal) {
      if (senal.aborted) {
        cancelar();
      } else {
        senal.addEventListener("abort", cancelar);
      }
    }
    const temporizador = setTimeout(cancelar, TIMEOUT_MS);
    const tokenUsado = this.token;

    const headers = armarEncabezados(cuerpo, this.token);

    let res: Response;
    try {
      res = await this.enviarPedido(ruta, metodo, headers, cuerpo, controlador.signal);
    } finally {
      clearTimeout(temporizador);
      if (senal) {
        senal.removeEventListener("abort", cancelar);
      }
    }

    return this.leerRespuesta<T>(res, tokenUsado);
  }

  private async enviarPedido(
    ruta: string,
    metodo: string,
    headers: Record<string, string>,
    cuerpo: unknown,
    senalInterna: AbortSignal
  ): Promise<Response> {
    try {
      return await fetch(`${API_URL}${ruta}`, {
        method: metodo,
        headers,
        body: armarCuerpo(cuerpo),
        signal: senalInterna,
      });
    } catch {
      throw new Error("No se pudo conectar con el servidor. Probá de nuevo en un momento.");
    }
  }

  private async leerRespuesta<T>(res: Response, tokenUsado: string | null): Promise<T> {
    let datos: { error?: string } | null = null;
    try {
      datos = limpiarNombresEnArbol(JSON.parse(await res.text())) as { error?: string } | null;
    } catch {
      datos = null;
    }

    const sesionVencida = res.status === 401 && tokenUsado !== null && tokenUsado === this.token;
    if (sesionVencida) {
      this.notificarObservadores(undefined);
    }

    if (!res.ok) {
      let mensaje = "El servidor no pudo completar la operación.";
      if (datos && typeof datos.error === "string") {
        mensaje = datos.error;
      }
      throw new ErrorDelServidor(mensaje, res.status);
    }
    return datos as T;
  }
}
