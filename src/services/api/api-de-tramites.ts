import type { Transporte } from "@/services/transporte";
import type { TramiteApi, TramiteDatos, TramiteDetalleApi, TramitePublicadoApi } from "@/types/api";

export class ApiDeTramites {
  constructor(private readonly transporte: Transporte) {}

  pedirTramitesPublicados() {
    return this.transporte.pedir<TramitePublicadoApi[]>("/tramites/publicados");
  }

  pedirTramites() {
    return this.transporte.pedir<TramiteApi[]>("/tramites");
  }

  pedirTramite(id: number) {
    return this.transporte.pedir<TramiteDetalleApi>(`/tramites/${id}`);
  }

  crearTramite(datos: TramiteDatos) {
    return this.transporte.pedir<TramiteApi>("/tramites", { metodo: "POST", cuerpo: datos });
  }

  actualizarTramite(id: number, datos: TramiteDatos) {
    return this.transporte.pedir<TramiteDetalleApi>(`/tramites/${id}`, { metodo: "PATCH", cuerpo: datos });
  }

  cambiarPublicacionDeTramite(id: number, publicar: boolean) {
    let accion = "despublicar";
    if (publicar) {
      accion = "publicar";
    }
    return this.transporte.pedir<{ mensaje: string }>(`/tramites/${id}/${accion}`, { metodo: "PATCH" });
  }

  eliminarTramite(id: number) {
    return this.transporte.pedir<null>(`/tramites/${id}`, { metodo: "DELETE" });
  }
}
