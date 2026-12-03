import { useAuth } from "@/hooks/use-contexto-de-auth";
import type { AccionesDeAcceso, RecuperacionDeClave, SesionActual } from "@/types/auth";

export function useSesionActual(): SesionActual {
  return useAuth();
}

export function useAccionesDeAcceso(): AccionesDeAcceso {
  return useAuth();
}

export function useRecuperacionDeClave(): RecuperacionDeClave {
  return useAuth();
}
