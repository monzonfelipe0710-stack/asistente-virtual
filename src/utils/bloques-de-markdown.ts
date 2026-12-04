type TokenDeMarkdown = {
  level: number;
  map: [number, number] | null;
};

export type InterpreteDeMarkdown = {
  parse: (texto: string, entorno: object) => TokenDeMarkdown[];
};

const DEFINICION_DE_ENLACE = /^ {0,3}\[[^\]\r\n]+\]:/m;
const LINEA_CON_SU_SALTO = /[^\r\n]*(?:\r\n|\r|\n|$)/g;

export function bloquesDeMarkdown(texto: string, interprete: InterpreteDeMarkdown): string[] {
  if (DEFINICION_DE_ENLACE.test(texto)) {
    return [texto];
  }

  const lineas = texto.match(LINEA_CON_SU_SALTO) ?? [];
  const bloques: string[] = [];
  for (const token of interprete.parse(texto, {})) {
    if (token.level === 0 && token.map !== null) {
      bloques.push(lineas.slice(token.map[0], token.map[1]).join(""));
    }
  }

  if (bloques.length === 0) {
    return [texto];
  }
  return bloques;
}
