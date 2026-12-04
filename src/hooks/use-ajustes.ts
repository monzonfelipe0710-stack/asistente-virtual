import { useSyncExternalStore } from "react";

import type { Ajustes, TamanoDeTexto } from "@/constants/accesibilidad";
import { AjustesDeAccesibilidad } from "@/services/ajustes-de-accesibilidad";

export function useAjustes(): Ajustes {
  const instancia = AjustesDeAccesibilidad.obtenerInstancia();
  return useSyncExternalStore(instancia.suscribir, instancia.obtener, instancia.obtener);
}

function useAjuste<K extends keyof Ajustes>(clave: K): Ajustes[K] {
  const instancia = AjustesDeAccesibilidad.obtenerInstancia();
  return useSyncExternalStore(
    instancia.suscribir,
    () => instancia.obtener()[clave],
    () => instancia.obtener()[clave]
  );
}

export function useReducirAnimaciones(): boolean {
  return useAjuste("reducirAnimaciones");
}

export function useAltoContraste(): boolean {
  return useAjuste("altoContraste");
}

export function useTamanoDeTexto(): TamanoDeTexto {
  return useAjuste("tamanoDeTexto");
}

export function useLetraLegible(): boolean {
  return useAjuste("letraLegible");
}
