import { useState } from "react";

import type { FormaDeAgregar } from "@/constants/formas-de-agregar";
import { selectorDeArchivos, apiDeDocumentos } from "@/services/composicion";
import type { CreadorDeDocumentos } from "@/services/creador-de-documentos";
import { pedirArchivo } from "@/services/pedir-archivo";
import type { SelectorDeArchivos } from "@/services/selector-de-archivos";
import type { ArchivoConTamano } from "@/types/archivos";
import { esUrlWeb, mensajeDeArchivoInvalido } from "@/utils/documentos";
import { mensajeDeError } from "@/utils/mensaje-de-error";

export function useAltaDeDocumentos(
  tramiteId: number,
  push: (mensaje: string) => void,
  cargarDocumentos: () => Promise<void>,
  creador: CreadorDeDocumentos = apiDeDocumentos,
  selector: SelectorDeArchivos = selectorDeArchivos
) {
  const [archivo, setArchivo] = useState<ArchivoConTamano | null>(null);
  const [nombreDocumento, setNombreDocumento] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [formaDeAgregar, setFormaDeAgregar] = useState<FormaDeAgregar>("Archivo");
  const [urlEnlace, setUrlEnlace] = useState("");

  async function elegirArchivo() {
    try {
      const elegido = await pedirArchivo(selector);
      if (elegido) setArchivo(elegido);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo abrir el selector de archivos."));
    }
  }

  async function agregarEnlace() {
    const nombre = nombreDocumento.trim();
    const url = urlEnlace.trim();
    if (!nombre) {
      push("Un enlace necesita un nombre");
      return;
    }
    if (!esUrlWeb(url)) {
      push("La dirección tiene que empezar con http:// o https://");
      return;
    }
    setSubiendo(true);
    try {
      await creador.crearEnlace(tramiteId, nombre, url);
      push("Enlace agregado");
      setNombreDocumento("");
      setUrlEnlace("");
      await cargarDocumentos();
    } catch (e) {
      push(mensajeDeError(e, "No se pudo agregar el enlace."));
    } finally {
      setSubiendo(false);
    }
  }

  async function subir() {
    if (!archivo) {
      push("Elegí un archivo PDF o DOCX");
      return;
    }
    const mensajeInvalido = mensajeDeArchivoInvalido(archivo);
    if (mensajeInvalido) {
      push(mensajeInvalido);
      return;
    }
    setSubiendo(true);
    let nombre: string | undefined = nombreDocumento.trim();
    if (nombre === "") {
      nombre = undefined;
    }
    try {
      await creador.subirDocumento(tramiteId, archivo, nombre);
      push("Documento subido");
      setArchivo(null);
      setNombreDocumento("");
      await cargarDocumentos();
    } catch (e) {
      push(mensajeDeError(e, "No se pudo subir el documento."));
    } finally {
      setSubiendo(false);
    }
  }

  return {
    archivo,
    nombreDocumento,
    fijarNombreDocumento: setNombreDocumento,
    subiendo,
    formaDeAgregar,
    fijarFormaDeAgregar: setFormaDeAgregar,
    urlEnlace,
    fijarUrlEnlace: setUrlEnlace,
    elegirArchivo,
    agregarEnlace,
    subir,
  };
}
