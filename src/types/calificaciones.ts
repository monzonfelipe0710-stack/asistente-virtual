import type { OPCIONES_DE_CALIFICACION } from "@/constants/calificaciones";
import type { QuejasPorTramiteApi } from "@/types/api";

export type Calificacion = (typeof OPCIONES_DE_CALIFICACION)[number];

export type AnchoEnPorcentaje = `${number}%`;

export type Queja = QuejasPorTramiteApi["porTramite"][number];

export interface FilaDeDesglose {
  nombre: string;
  cantidad: number;
}

export interface Pedido {
  desde: string;
  hasta: string;
  tramiteId: number | null;
  calificacion: number | null;
  page: number;
  version: number;
}

export interface ValoresDeFiltro {
  desde: string;
  hasta: string;
  tramite: string;
  calificacion: Calificacion;
}

export interface ResumenDelReporte {
  total: number;
  paginas: number;
  motivos: FilaDeDesglose[];
  topicos: FilaDeDesglose[];
  satisfaccion: string;
}

export interface OpinionVista {
  id: number;
  fecha: string;
  titulo: string;
  esUtil: boolean;
  respuesta: string;
  motivo: string;
  topico: string;
  tramiteId: number | null;
}
