import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "./AuthContext";
import type { ChatMessage } from "@/tipos/chat";
import { readJSON, writeJSON } from "@/servicios/storage";

export interface Conversacion {
  id: string;
  titulo: string;
  actualizada: string;
  mensajes: ChatMessage[];
  fijada?: boolean;
}

interface ChatValue {
  conversaciones: Conversacion[];
  activa: string;
  nuevoChat: () => void;
  abrir: (id: string) => void;
  eliminar: (id: string) => void;
  renombrar: (id: string, titulo: string) => void;
  alternarFijada: (id: string) => void;
  guardar: (id: string, mensajes: ChatMessage[]) => void;
  obtener: (id: string) => Conversacion | undefined;
}

const CLAVE = "chats";
const MAXIMO_DE_CHATS = 30;
const LARGO_DEL_TITULO = 40;

const ChatContext = createContext<ChatValue | null>(null);

export function useConversacion(): ChatValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useConversacion debe usarse dentro de ChatProvider");
  return ctx;
}

function nuevoId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function tituloDe(mensajes: ChatMessage[]) {
  const primeraPregunta = mensajes.find((mensaje) => mensaje.type === "user");
  if (primeraPregunta === undefined) {
    return "Chat nuevo";
  }
  const texto = primeraPregunta.text.trim();
  if (texto.length <= LARGO_DEL_TITULO) {
    return texto;
  }
  return `${texto.slice(0, LARGO_DEL_TITULO).trimEnd()}…`;
}

function ordenar(lista: Conversacion[]) {
  const fijadas = lista.filter((conversacion) => conversacion.fijada);
  const otras = lista.filter((conversacion) => !conversacion.fijada).slice(0, MAXIMO_DE_CHATS);
  return [...fijadas, ...otras];
}

function agregarLasQueFaltan(actuales: Conversacion[], guardadas: Conversacion[]) {
  const resultado = [...actuales];
  for (const guardada of guardadas) {
    const yaEsta = actuales.some((actual) => actual.id === guardada.id);
    if (!yaEsta) {
      resultado.push(guardada);
    }
  }
  return resultado;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([]);
  const [activa, setActiva] = useState(nuevoId);
  const [cargadoDe, setCargadoDe] = useState<string | null>(null);
  const [usuarioPrevio, setUsuarioPrevio] = useState(userId);
  const ultimas = useRef(conversaciones);
  const cargado = userId !== null && cargadoDe === userId;

  if (usuarioPrevio !== userId) {
    setUsuarioPrevio(userId);
    setCargadoDe(null);
    if (usuarioPrevio !== null) {
      setConversaciones([]);
      setActiva(nuevoId());
    }
  }

  useEffect(() => {
    ultimas.current = conversaciones;
  }, [conversaciones]);

  useEffect(() => {
    if (!userId) return;

    let vigente = true;
    readJSON<Conversacion[]>(`${CLAVE}:${userId}`, []).then((leidas) => {
      if (!vigente) return;
      let guardadas: Conversacion[] = [];
      if (Array.isArray(leidas)) {
        guardadas = leidas;
      }
      setConversaciones((actuales) => ordenar(agregarLasQueFaltan(actuales, guardadas)));
      setCargadoDe(userId);
    });
    return () => {
      vigente = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!cargado || !userId) return;
    writeJSON(`${CLAVE}:${userId}`, conversaciones);
  }, [conversaciones, cargado, userId]);

  const nuevoChat = useCallback(() => setActiva(nuevoId()), []);

  const abrir = useCallback((id: string) => setActiva(id), []);

  const eliminar = useCallback((id: string) => {
    setConversaciones((actuales) => actuales.filter((conversacion) => conversacion.id !== id));
    setActiva((actual) => {
      if (actual === id) {
        return nuevoId();
      }
      return actual;
    });
  }, []);

  const renombrar = useCallback((id: string, titulo: string) => {
    const limpio = titulo.trim();
    if (!limpio) return;
    setConversaciones((actuales) =>
      actuales.map((conversacion) => {
        if (conversacion.id === id) {
          return { ...conversacion, titulo: limpio };
        }
        return conversacion;
      })
    );
  }, []);

  const alternarFijada = useCallback((id: string) => {
    setConversaciones((actuales) => {
      const cambiadas = actuales.map((conversacion) => {
        if (conversacion.id === id) {
          return { ...conversacion, fijada: !conversacion.fijada };
        }
        return conversacion;
      });
      return ordenar(cambiadas);
    });
  }, []);

  const guardar = useCallback(
    (id: string, mensajes: ChatMessage[]) => {
      if (!userId || mensajes.length === 0) return;
      setConversaciones((actuales) => {
        const existente = actuales.find((actual) => actual.id === id);
        let titulo = tituloDe(mensajes);
        if (existente !== undefined && typeof existente.titulo === "string") {
          titulo = existente.titulo;
        }
        const conversacion: Conversacion = {
          ...existente,
          id,
          titulo,
          actualizada: new Date().toISOString(),
          mensajes,
        };
        const otras = actuales.filter((actual) => actual.id !== id);
        return ordenar([conversacion, ...otras]);
      });
    },
    [userId]
  );

  const obtener = useCallback((id: string) => {
    return ultimas.current.find((conversacion) => conversacion.id === id);
  }, []);

  const value = useMemo(
    () => ({ conversaciones, activa, nuevoChat, abrir, eliminar, renombrar, alternarFijada, guardar, obtener }),
    [conversaciones, activa, nuevoChat, abrir, eliminar, renombrar, alternarFijada, guardar, obtener]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
