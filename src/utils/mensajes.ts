import type { MensajeChat } from "@/types/api";
import type { ChatMessage } from "@/types/chat";

const MAX_MENSAJES = 20;
const MAX_TEXTO_USUARIO = 500;
const MAX_TEXTO_ASISTENTE = 6000;
const CARACTERES_DE_MARKDOWN = ["\\", "[", "]", "<", ">"];

function convertir(mensajes: ChatMessage[]): MensajeChat[] {
  const historial: MensajeChat[] = [];
  for (const mensaje of mensajes) {
    if (mensaje.text.trim().length === 0) {
      continue;
    }
    let rol: MensajeChat["rol"] = "asistente";
    let largoMaximo = MAX_TEXTO_ASISTENTE;
    if (mensaje.type === "user") {
      rol = "usuario";
      largoMaximo = MAX_TEXTO_USUARIO;
    }
    const item: MensajeChat = { rol, texto: mensaje.text.slice(0, largoMaximo) };
    if (rol === "asistente" && mensaje.tipo) {
      item.tipo = mensaje.tipo;
    }
    historial.push(item);
  }
  return historial;
}

function escapar(texto: string): string {
  let resultado = "";
  for (const caracter of texto) {
    if (CARACTERES_DE_MARKDOWN.includes(caracter)) {
      resultado += "\\";
    }
    resultado += caracter;
  }
  return resultado;
}

export function armarHistorial(mensajes: ChatMessage[], pregunta: string): MensajeChat[] {
  const historial = convertir(mensajes);
  const ultimo = historial[historial.length - 1];
  const texto = pregunta.slice(0, MAX_TEXTO_USUARIO);
  const preguntaYaEsta = ultimo !== undefined && ultimo.rol === "usuario" && ultimo.texto === texto;
  if (!preguntaYaEsta) {
    historial.push({ rol: "usuario", texto });
  }
  return historial.slice(-MAX_MENSAJES);
}

export function armarTextoDeRespuesta(respuesta: string, opciones: { nombre: string }[]): string {
  if (opciones.length === 0) {
    return respuesta;
  }
  const lineas: string[] = [];
  for (const opcion of opciones) {
    lineas.push(`- ${escapar(opcion.nombre)}`);
  }
  return `${respuesta}\n\n${lineas.join("\n")}`;
}
