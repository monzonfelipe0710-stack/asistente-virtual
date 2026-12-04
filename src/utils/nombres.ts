export const PREFIJO_DE_ORDEN = /^[A-Z]\s*-\s+(?=\S)/;

export function limpiarNombresEnArbol(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) {
      const actual = valor[i];
      const limpio = limpiarNombresEnArbol(actual);
      if (limpio !== actual) valor[i] = limpio;
    }
    return valor;
  }
  if (valor !== null && typeof valor === "object") {
    const objeto = valor as Record<string, unknown>;
    for (const clave of Object.keys(objeto)) {
      const actual = objeto[clave];
      let limpio = limpiarNombresEnArbol(actual);
      if (clave === "nombre" && typeof actual === "string") {
        limpio = actual.replace(PREFIJO_DE_ORDEN, "");
      }
      if (limpio !== actual) objeto[clave] = limpio;
    }
  }
  return valor;
}
