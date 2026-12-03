import { createContext, useContext } from "react";

import type { ChatValue } from "@/types/chat";

export const ContextoDeChat = createContext<ChatValue | null>(null);

export function useConversacion(): ChatValue {
  const ctx = useContext(ContextoDeChat);
  if (!ctx) throw new Error("useConversacion debe usarse dentro de ChatProvider");
  return ctx;
}
