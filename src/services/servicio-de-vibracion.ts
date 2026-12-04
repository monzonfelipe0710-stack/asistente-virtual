import type { PreferenciaDeVibracion } from "./preferencia-de-vibracion";
import type { Vibrador } from "./vibrador";

export class ServicioDeVibracion {
  constructor(
    private vibrador: Vibrador,
    private preferencia: PreferenciaDeVibracion,
    private obtenerPlataforma: () => string
  ) {}

  private permitido(): boolean {
    return this.obtenerPlataforma() !== "web" && this.preferencia.vibracionActiva();
  }

  vibrarAlMantener(): void {
    if (this.permitido()) {
      this.vibrador.impactoMedio();
    }
  }

  vibrarAlElegir(): void {
    if (this.permitido()) {
      this.vibrador.seleccion();
    }
  }

  vibrarAlConfirmar(): void {
    if (this.permitido()) {
      this.vibrador.exito();
    }
  }

  vibrarAlAdvertir(): void {
    if (this.permitido()) {
      this.vibrador.advertencia();
    }
  }

  vibrarSuave(): void {
    if (this.permitido()) {
      this.vibrador.impactoSuave();
    }
  }
}
