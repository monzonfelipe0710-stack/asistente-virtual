export const ENLACE_MARKDOWN = /\[((?:\\.|[^\]\\])*)\]\(((?:\\.|[^)\\])*)\)/g;
export const CARACTER_ESCAPADO = /\\([[\]\\<>()])/g;

export function textoParaCopiar(texto: string) {
  const conEnlacesLegibles = texto.replace(ENLACE_MARKDOWN, "$1 ($2)");
  const sinNegritas = conEnlacesLegibles.split("**").join("");
  return sinNegritas.replace(CARACTER_ESCAPADO, "$1");
}
