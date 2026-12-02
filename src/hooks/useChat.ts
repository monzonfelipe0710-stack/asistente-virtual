import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/tipos/chat";
import { calificarConsulta, consultarChat, mensajeDeError, type MensajeChat } from "@/servicios/backend";

const MAX_MENSAJES = 20;
const MAX_TEXTO_USUARIO = 500;
const MAX_TEXTO_ASISTENTE = 6000;
const CARACTERES_DE_MARKDOWN = ["\\", "[", "]", "<", ">"];

function convertirMensajes(mensajes: ChatMessage[]): MensajeChat[] {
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

function armarHistorial(mensajes: ChatMessage[], pregunta: string): MensajeChat[] {
  const historial = convertirMensajes(mensajes);
  const ultimo = historial[historial.length - 1];
  const texto = pregunta.slice(0, MAX_TEXTO_USUARIO);
  const preguntaYaEsta = ultimo !== undefined && ultimo.rol === "usuario" && ultimo.texto === texto;
  if (!preguntaYaEsta) {
    historial.push({ rol: "usuario", texto });
  }
  return historial.slice(-MAX_MENSAJES);
}

function escaparMarkdown(texto: string): string {
  let resultado = "";
  for (const caracter of texto) {
    if (CARACTERES_DE_MARKDOWN.includes(caracter)) {
      resultado += "\\";
    }
    resultado += caracter;
  }
  return resultado;
}

function armarTextoDeRespuesta(respuesta: string, opciones: { nombre: string }[]): string {
  if (opciones.length === 0) {
    return respuesta;
  }
  const lineas: string[] = [];
  for (const opcion of opciones) {
    lineas.push(`- ${escaparMarkdown(opcion.nombre)}`);
  }
  return `${respuesta}\n\n${lineas.join("\n")}`;
}

function calcularSiguienteId(mensajes: ChatMessage[]): number {
  let mayor = 0;
  for (const mensaje of mensajes) {
    if (mensaje.id > mayor) {
      mayor = mensaje.id;
    }
  }
  return mayor + 1;
}

function buscarUltimaPregunta(mensajes: ChatMessage[]): ChatMessage | undefined {
  for (let indice = mensajes.length - 1; indice >= 0; indice--) {
    if (mensajes[indice].type === "user") {
      return mensajes[indice];
    }
  }
  return undefined;
}

export function useChat(
  inicial: ChatMessage[] = [],
  onCambio?: (mensajes: ChatMessage[]) => void
) {
  const [messages, setMessages] = useState<ChatMessage[]>(inicial);
  const [isTyping, setIsTyping] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const [interrumpido, setInterrumpido] = useState(false);
  const siguienteId = useRef(calcularSiguienteId(inicial));
  const mensajesIniciales = useRef(messages);
  const mensajesActuales = useRef(messages);
  const ultimaConsulta = useRef("");
  const pedidoActual = useRef<AbortController | null>(null);

  useEffect(() => {
    mensajesActuales.current = messages;
    if (messages === mensajesIniciales.current) {
      return;
    }
    if (onCambio) {
      onCambio(messages);
    }
  }, [messages, onCambio]);

  useEffect(() => {
    return () => {
      if (pedidoActual.current) {
        pedidoActual.current.abort();
      }
    };
  }, []);

  const agregar = useCallback((type: ChatMessage["type"], text: string, extra?: Partial<ChatMessage>) => {
    const id = siguienteId.current;
    siguienteId.current = id + 1;
    const mensaje: ChatMessage = {
      ...extra,
      id,
      type,
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages((anteriores) => [...anteriores, mensaje]);
  }, []);

  const preguntar = useCallback(
    async (text: string) => {
      ultimaConsulta.current = text;
      const pedido = new AbortController();
      pedidoActual.current = pedido;
      setFallo(null);
      setInterrumpido(false);
      setIsTyping(true);
      try {
        const historial = armarHistorial(mensajesActuales.current, text);
        const resultado = await consultarChat(historial, pedido.signal);
        if (!pedido.signal.aborted) {
          agregar("bot", armarTextoDeRespuesta(resultado.respuesta, resultado.opciones), {
            tipo: resultado.tipo,
            consultaId: resultado.consultaId ?? null,
            calificarToken: resultado.calificarToken ?? null,
          });
        }
      } catch (error) {
        if (!pedido.signal.aborted) {
          setFallo(mensajeDeError(error, "No se pudo obtener la respuesta."));
        }
      } finally {
        if (pedidoActual.current === pedido) {
          pedidoActual.current = null;
          setIsTyping(false);
        }
      }
    },
    [agregar]
  );

  const send = useCallback(
    (text: string) => {
      agregar("user", text);
      return preguntar(text);
    },
    [agregar, preguntar]
  );

  const reintentar = useCallback(() => {
    return preguntar(ultimaConsulta.current);
  }, [preguntar]);

  // Saca la última respuesta y vuelve a hacer la misma pregunta: la nueva respuesta la reemplaza.
  const regenerar = useCallback(() => {
    const actuales = mensajesActuales.current;
    const ultimo = actuales[actuales.length - 1];
    if (ultimo === undefined || ultimo.type !== "bot") return;
    if (pedidoActual.current !== null) return;
    const sinLaUltima = actuales.slice(0, -1);
    const pregunta = buscarUltimaPregunta(sinLaUltima);
    if (pregunta === undefined) return;
    mensajesActuales.current = sinLaUltima;
    setMessages(sinLaUltima);
    return preguntar(pregunta.text);
  }, [preguntar]);

  // Lanza el error del server (por ejemplo 409 si ya se calificó) para que la pantalla lo muestre.
  const calificar = useCallback(async (id: number, calificacion: 0 | 1, motivo?: string) => {
    const mensaje = mensajesActuales.current.find((actual) => actual.id === id);
    if (mensaje === undefined || !mensaje.consultaId) return;
    await calificarConsulta(mensaje.consultaId, calificacion, { motivo, token: mensaje.calificarToken });
    setMessages((anteriores) =>
      anteriores.map((anterior) => {
        if (anterior.id === id) {
          return { ...anterior, calificacion };
        }
        return anterior;
      })
    );
  }, []);

  const detener = useCallback(() => {
    if (!pedidoActual.current) return;
    pedidoActual.current.abort();
    pedidoActual.current = null;
    setIsTyping(false);
    setInterrumpido(true);
  }, []);

  return { messages, isTyping, send, fallo, interrumpido, reintentar, regenerar, calificar, detener };
}
