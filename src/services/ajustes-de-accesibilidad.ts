import { AJUSTES_POR_DEFECTO, type Ajustes } from "@/constants/accesibilidad";
import { almacenamiento } from "@/services/storage";
import { Sujeto } from "@/utils/sujeto";
import { PreferenciaDeVibracion } from "./preferencia-de-vibracion";
import { RepositorioDeAjustes, type PersistenciaDeAjustes } from "./repositorio-de-ajustes";

export class AjustesDeAccesibilidad extends Sujeto<Ajustes> implements PreferenciaDeVibracion {
  private static instancia: AjustesDeAccesibilidad | undefined;

  private ajustes: Ajustes = AJUSTES_POR_DEFECTO;

  private constructor(private persistencia: PersistenciaDeAjustes) {
    super();
  }

  static obtenerInstancia(): AjustesDeAccesibilidad {
    if (!AjustesDeAccesibilidad.instancia) {
      AjustesDeAccesibilidad.instancia = new AjustesDeAccesibilidad(new RepositorioDeAjustes(almacenamiento));
    }
    return AjustesDeAccesibilidad.instancia;
  }

  obtener = (): Ajustes => this.ajustes;

  cambiar(cambios: Partial<Ajustes>): void {
    this.ajustes = { ...this.ajustes, ...cambios };
    this.notificarObservadores(this.ajustes);
    this.persistencia.guardar(this.ajustes);
  }

  async cargar(): Promise<void> {
    const guardados = await this.persistencia.leer();
    this.ajustes = { ...this.ajustes, ...guardados };
    this.notificarObservadores(this.ajustes);
  }

  sonPorDefecto(): boolean {
    const claves = Object.keys(AJUSTES_POR_DEFECTO) as (keyof Ajustes)[];
    for (const clave of claves) {
      if (this.ajustes[clave] !== AJUSTES_POR_DEFECTO[clave]) {
        return false;
      }
    }
    return true;
  }

  restablecer(): void {
    this.cambiar(AJUSTES_POR_DEFECTO);
  }

  vibracionActiva(): boolean {
    return this.ajustes.vibracion;
  }
}
