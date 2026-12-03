export const PREFIJO_DE_ORDEN = /^[A-Z]\s*-\s+(?=\S)/;

export function limpiarNombres(clave: string, valor: unknown) {
  if (clave === "nombre" && typeof valor === "string") return valor.replace(PREFIJO_DE_ORDEN, "");
  return valor;
}
