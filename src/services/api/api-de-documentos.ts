import { API_URL } from "@/constants/api";
import type { CreadorDePartesDeArchivo } from "@/services/creador-de-partes-de-archivo";
import type { Transporte } from "@/services/transporte";
import type { ArchivoElegido, DocumentoApi } from "@/types/api";

export class ApiDeDocumentos {
  constructor(
    private readonly transporte: Transporte,
    private readonly creadorDePartes: CreadorDePartesDeArchivo,
    private readonly obtenerPlataforma: () => string
  ) {}

  pedirDocumentos(tramiteId: number) {
    return this.transporte.pedir<DocumentoApi[]>(`/tramites/${tramiteId}/documentos`);
  }

  async subirDocumento(tramiteId: number, archivo: ArchivoElegido, nombre?: string) {
    const formulario = new FormData();
    const parte = this.creadorDePartes.crearParte(this.obtenerPlataforma(), archivo);
    await parte.agregarA(formulario);
    if (nombre) formulario.append("nombre", nombre);
    return this.transporte.pedir<DocumentoApi>(`/tramites/${tramiteId}/documentos`, {
      metodo: "POST",
      cuerpo: formulario,
    });
  }

  crearEnlace(tramiteId: number, nombre: string, urlExterna: string) {
    return this.transporte.pedir<DocumentoApi>(`/tramites/${tramiteId}/documentos`, {
      metodo: "POST",
      cuerpo: { nombre, urlExterna },
    });
  }

  async actualizarDocumento(
    tramiteId: number,
    documentoId: number,
    cambios: { nombre?: string; urlExterna?: string; archivo?: ArchivoElegido }
  ) {
    const ruta = `/tramites/${tramiteId}/documentos/${documentoId}`;
    if (cambios.archivo) {
      const formulario = new FormData();
      const parte = this.creadorDePartes.crearParte(this.obtenerPlataforma(), cambios.archivo);
      await parte.agregarA(formulario);
      if (cambios.nombre !== undefined) formulario.append("nombre", cambios.nombre);
      return this.transporte.pedir<DocumentoApi>(ruta, { metodo: "PATCH", cuerpo: formulario });
    }
    const cuerpo: { nombre?: string; urlExterna?: string } = {};
    if (cambios.nombre !== undefined) cuerpo.nombre = cambios.nombre;
    if (cambios.urlExterna !== undefined) cuerpo.urlExterna = cambios.urlExterna;
    return this.transporte.pedir<DocumentoApi>(ruta, { metodo: "PATCH", cuerpo });
  }

  urlDeDescargaPublica(documentoId: number) {
    return `${API_URL}/documentos/${documentoId}/descargar`;
  }

  pedirUrlDeDescarga(tramiteId: number, documentoId: number) {
    return this.transporte.pedir<{ url: string }>(`/tramites/${tramiteId}/documentos/${documentoId}/descargar`);
  }

  eliminarDocumento(tramiteId: number, documentoId: number) {
    return this.transporte.pedir<null>(`/tramites/${tramiteId}/documentos/${documentoId}`, { metodo: "DELETE" });
  }
}
