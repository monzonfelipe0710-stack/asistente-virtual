import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ContextoDeChatActivo, ContextoDeListaDeChats } from "@/hooks/use-contexto-de-chat";
import { useAuth } from "@/hooks/use-contexto-de-auth";
import { repositorioDeConversaciones } from "@/services/composicion";
import type { ChatMessage, Conversacion } from "@/types/chat";
import { agregarLasQueFaltan, nuevoId, ordenar, tituloDe } from "@/utils/conversaciones";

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
    repositorioDeConversaciones.cargar(userId).then((leidas) => {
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
    repositorioDeConversaciones.guardar(userId, conversaciones);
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

  const valorActivo = useMemo(
    () => ({ activa, nuevoChat, abrir, eliminar, renombrar, alternarFijada, guardar, obtener }),
    [activa, nuevoChat, abrir, eliminar, renombrar, alternarFijada, guardar, obtener]
  );
  const valorLista = useMemo(() => ({ conversaciones }), [conversaciones]);

  return (
    <ContextoDeChatActivo.Provider value={valorActivo}>
      <ContextoDeListaDeChats.Provider value={valorLista}>{children}</ContextoDeListaDeChats.Provider>
    </ContextoDeChatActivo.Provider>
  );
}
