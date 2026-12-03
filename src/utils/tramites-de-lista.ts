import type { SectorApi, TramiteApi } from "@/types/api";
import type { ArchivoConTamano } from "@/types/archivos";
import type { Filtro } from "@/types/tramites";
import { formatearCosto } from "@/utils/costo";

export function filtrarPorEstado(lista: TramiteApi[], filtro: Filtro) {
  if (filtro === "todos") return lista;
  if (filtro === "aceptados") return lista.filter((t) => t.publicado);
  return lista.filter((t) => !t.publicado);
}

export function armarMensajeGuardado(accion: string, archivos: ArchivoConTamano[], fallidos: string[]) {
  if (fallidos.length > 0) {
    return `${accion}, pero no se pudieron subir: ${fallidos.join(", ")}`;
  }
  if (archivos.length > 0) {
    const palabra = archivos.length === 1 ? "archivo" : "archivos";
    return `${accion} con ${archivos.length} ${palabra}`;
  }
  return accion;
}

export function textoVacio(busqueda: string, filtro: Filtro) {
  if (busqueda.trim()) return "No hay trámites que coincidan con la búsqueda.";
  if (filtro === "aceptados") return "No hay trámites aceptados.";
  if (filtro === "sinAceptar") return "No hay trámites sin aceptar.";
  return "Todavía no creaste trámites. Empezá con “Registrar ingreso”.";
}

export function armarDetalleDeFila(tramite: TramiteApi, soloMios: boolean) {
  const partes: string[] = [];
  if (tramite.sector.nombre) {
    partes.push(tramite.sector.nombre);
  }
  if (!soloMios && tramite.encargado.nombre) {
    partes.push(tramite.encargado.nombre);
  }
  const costo = formatearCosto(tramite.costo);
  if (costo) {
    partes.push(costo);
  }
  return partes.join(" · ");
}

export function puedeGestionarTramite(
  tramite: TramiteApi | undefined,
  esSuperusuario: boolean,
  sectores: SectorApi[]
) {
  if (esSuperusuario) return false;
  if (!tramite) return false;
  return sectores.some((s) => s.id === tramite.sectorId);
}
