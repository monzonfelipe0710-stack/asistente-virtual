import { createContext, useContext, useMemo } from "react";

import type { ChatActivo, ChatValue, ListaDeConversaciones } from "@/types/chat";

export const ContextoDeChatActivo = createContext<ChatActivo | null>(null);
export const ContextoDeListaDeChats = createContext<ListaDeConversaciones | null>(null);

export function useChatActivo(): ChatActivo {
  const ctx = useContext(ContextoDeChatActivo);
  if (!ctx) throw new Error("useChatActivo debe usarse dentro de ChatProvider");
  return ctx;
}

export function useListaDeChats(): ListaDeConversaciones {
  const ctx = useContext(ContextoDeListaDeChats);
  if (!ctx) throw new Error("useListaDeChats debe usarse dentro de ChatProvider");
  return ctx;
}

export function useConversacion(): ChatValue {
  const activo = useContext(ContextoDeChatActivo);
  const lista = useContext(ContextoDeListaDeChats);
  const valor = useMemo(() => {
    if (!activo || !lista) return null;
    return { ...activo, ...lista };
  }, [activo, lista]);
  if (!valor) throw new Error("useConversacion debe usarse dentro de ChatProvider");
  return valor;
}
