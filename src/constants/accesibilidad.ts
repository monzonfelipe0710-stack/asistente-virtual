export const ESCALAS = { Normal: 1, Grande: 1.15, "Muy grande": 1.3, Enorme: 1.6 } as const;

export type TamanoDeTexto = keyof typeof ESCALAS;

export interface Ajustes {
  tamanoDeTexto: TamanoDeTexto;
  altoContraste: boolean;
  reducirAnimaciones: boolean;
  letraLegible: boolean;
  vibracion: boolean;
}

export const AJUSTES_POR_DEFECTO: Ajustes = {
  tamanoDeTexto: "Normal",
  altoContraste: false,
  reducirAnimaciones: false,
  letraLegible: false,
  vibracion: true,
};
