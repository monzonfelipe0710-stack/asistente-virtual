import { useState, type Dispatch, type SetStateAction } from "react";

import type { ActualizadorDeDocumentos } from "@/services/actualizador-de-documentos";
import { apiDeDocumentos, selectorDeArchivos } from "@/services/composicion";
import { pedirArchivo } from "@/services/pedir-archivo";
import type { SelectorDeArchivos } from "@/services/selector-de-archivos";
import type { DocumentoApi } from "@/types/api";
import type { ArchivoConTamano } from "@/types/archivos";
import { calcularCambiosDeDocumento, esUrlWeb, mensajeDeArchivoInvalido } from "@/utils/documentos";
import { mensajeDeError } from "@/utils/mensaje-de-error";

export function useEdicionDeDocumentos(
  tramiteId: number,
  push: (mensaje: string) => void,
  fijarDocumentos: Dispatch<SetStateAction<DocumentoApi[]>>,
  actualizador: ActualizadorDeDocumentos = apiDeDocumentos,
  selector: SelectorDeArchivos = selectorDeArchivos
) {
  const [editando, setEditando] = useState<DocumentoApi | null>(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [urlEditada, setUrlEditada] = useState("");
  const [archivoNuevo, setArchivoNuevo] = useState<ArchivoConTamano | null>(null);
  const [guardando, setGuardando] = useState(false);

  function abrirEdicion(doc: DocumentoApi) {
    setEditando(doc);
    setNombreEditado(doc.nombre);
    setUrlEditada(doc.urlExterna ?? "");
    setArchivoNuevo(null);
  }

  function cerrarEdicion() {
    setEditando(null);
  }

  async function elegirArchivoNuevo() {
    try {
      const elegido = await pedirArchivo(selector);
      if (elegido) setArchivoNuevo(elegido);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo abrir el selector de archivos."));
    }
  }

  async function guardarEdicion() {
    const doc = editando;
    if (!doc) return;
    const nombre = nombreEditado.trim();
    const url = urlEditada.trim();
    if (!nombre) {
      push("El nombre no puede quedar vacío");
      return;
    }
    if (doc.urlExterna && !esUrlWeb(url)) {
      push("La dirección tiene que empezar con http:// o https://");
      return;
    }
    if (archivoNuevo) {
      const mensajeInvalido = mensajeDeArchivoInvalido(archivoNuevo);
      if (mensajeInvalido) {
        push(mensajeInvalido);
        return;
      }
    }
    const { cambios, noHayCambios } = calcularCambiosDeDocumento(doc, nombre, url, archivoNuevo);
    if (noHayCambios) {
      setEditando(null);
      return;
    }
    setGuardando(true);
    try {
      const actualizado = await actualizador.actualizarDocumento(tramiteId, doc.id, cambios);
      fijarDocumentos((lista) =>
        lista.map((documento) => {
          if (documento.id === doc.id) return actualizado;
          return documento;
        })
      );
      push(cambios.archivo ? "Archivo reemplazado" : "Documento actualizado");
      setEditando(null);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo guardar el documento."));
    } finally {
      setGuardando(false);
    }
  }

  return {
    editando,
    nombreEditado,
    fijarNombreEditado: setNombreEditado,
    urlEditada,
    fijarUrlEditada: setUrlEditada,
    archivoNuevo,
    guardando,
    elegirArchivoNuevo,
    abrirEdicion,
    cerrarEdicion,
    guardarEdicion,
  };
}
