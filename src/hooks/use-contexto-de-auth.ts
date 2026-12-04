import { createContext, useContext } from "react";

import type { AuthValue } from "@/types/auth";

export const ContextoDeAuth = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const ctx = useContext(ContextoDeAuth);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
