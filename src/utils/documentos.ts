import { EXTENSIONES_PERMITIDAS, MAX_ARCHIVO } from "@/constants/documentos";
import type { ArchivoConTamano } from "@/types/archivos";
import type { DocumentoApi } from "@/types/api";
import { formatFileSize } from "@/utils/file";

export interface CambiosDeDocumento {
  nombre?: string;
  urlExterna?: string;
  archivo?: ArchivoConTamano;
}

export function extensionDe(nombre: string) {
  const partes = nombre.split(".");
  if (partes.length <= 1) return "";
  const ultimaParte = partes[partes.length - 1];
  return ultimaParte.toLowerCase();
}

export function esUrlWeb(valor: string) {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    return false;
  }
  const esHttp = url.protocol === "http:" || url.protocol === "https:";
  if (!esHttp) return false;
  return url.hostname.length > 0;
}

export function sitioDe(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function descripcionDe(doc: DocumentoApi) {
  if (doc.urlExterna) return `Enlace · ${sitioDe(doc.urlExterna)}`;
  const extension = extensionDe(doc.nombre);
  if (extension === "") return "Archivo";
  return extension.toUpperCase();
}

export function mensajeDeArchivoInvalido(archivo: ArchivoConTamano) {
  if (!EXTENSIONES_PERMITIDAS.includes(extensionDe(archivo.name))) {
    return "Solo se permiten archivos PDF o DOCX";
  }
  if (archivo.size != null && archivo.size > MAX_ARCHIVO) {
    return "El archivo supera los 10 MB";
  }
  return null;
}

export function tamanoDeArchivo(archivo: ArchivoConTamano | null) {
  if (!archivo) return "";
  if (!archivo.size) return "";
  return formatFileSize(archivo.size);
}

export function calcularCambiosDeDocumento(
  documento: DocumentoApi,
  nombre: string,
  url: string,
  archivoNuevo: ArchivoConTamano | null
) {
  const cambios: CambiosDeDocumento = {};
  if (nombre !== documento.nombre) {
    cambios.nombre = nombre;
  }
  if (documento.urlExterna && url !== documento.urlExterna) {
    cambios.urlExterna = url;
  }
  if (archivoNuevo) {
    cambios.archivo = archivoNuevo;
  }
  const noHayCambios = cambios.nombre === undefined && cambios.urlExterna === undefined && !cambios.archivo;
  return { cambios, noHayCambios };
}
