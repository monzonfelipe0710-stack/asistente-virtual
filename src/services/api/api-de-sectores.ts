import type { Transporte } from "@/services/transporte";
import type { SectorApi } from "@/types/api";

export class ApiDeSectores {
  constructor(private readonly transporte: Transporte) {}

  pedirSectores() {
    return this.transporte.pedir<SectorApi[]>("/sectores");
  }

  pedirMisSectores() {
    return this.transporte.pedir<SectorApi[]>("/usuarios/me/sectores");
  }

  pedirSectoresDeUsuario(usuarioId: string) {
    return this.transporte.pedir<SectorApi[]>(`/usuarios/${usuarioId}/sectores`);
  }

  asignarSectoresAUsuario(usuarioId: string, sectorIds: number[]) {
    return this.transporte.pedir<{ mensaje: string; sectores: SectorApi[] }>(`/usuarios/${usuarioId}/sectores`, {
      metodo: "PUT",
      cuerpo: { sectorIds },
    });
  }
}
