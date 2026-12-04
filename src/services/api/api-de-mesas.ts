import type { Transporte } from "@/services/transporte";
import type { DatosDeContactoDeMesa, MesaApi } from "@/types/api";

export class ApiDeMesas {
  constructor(private readonly transporte: Transporte) {}

  pedirMesas() {
    return this.transporte.pedir<MesaApi[]>("/mesas");
  }

  editarMesa(id: number, datos: DatosDeContactoDeMesa) {
    return this.transporte.pedir<{ mensaje: string; mesa: MesaApi }>(`/mesas/${id}`, {
      metodo: "PATCH",
      cuerpo: datos,
    });
  }
}
