export const FORMAS_DE_AGREGAR = ["Archivo", "Enlace"] as const;

export type FormaDeAgregar = (typeof FORMAS_DE_AGREGAR)[number];
