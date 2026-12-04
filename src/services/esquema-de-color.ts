import { Appearance, Platform } from "react-native";

import { Sujeto } from "@/utils/sujeto";

export type Esquema = "light" | "dark";

export class EsquemaDeColor extends Sujeto<Esquema> {
  private static instancia: EsquemaDeColor | undefined;

  private esquema: Esquema = "light";

  private constructor() {
    super();
  }

  static obtenerInstancia(): EsquemaDeColor {
    if (!EsquemaDeColor.instancia) {
      EsquemaDeColor.instancia = new EsquemaDeColor();
    }
    return EsquemaDeColor.instancia;
  }

  obtener = (): Esquema => this.esquema;

  cambiar(siguiente: Esquema): void {
    this.esquema = siguiente;
    Appearance.setColorScheme?.(siguiente);
    if (Platform.OS === "web") {
      const meta = document.querySelector("meta[name=\"color-scheme\"]");
      if (meta) {
        meta.setAttribute("content", siguiente);
      }
    }
    this.notificarObservadores(this.esquema);
  }
}
