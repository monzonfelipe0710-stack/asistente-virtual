export interface MensajeChat {
  rol: "usuario" | "asistente";
  texto: string;
  tipo?: "respuesta" | "aclaracion" | "conversacion";
}

export interface RespuestaChat {
  tipo: "respuesta" | "aclaracion" | "conversacion";
  respuesta: string;
  tramitesEncontrados: { id: number; nombre: string }[];
  opciones: { id: number; nombre: string }[];
  encontrado: boolean;
  consultaId?: number | null;
  calificarToken?: string | null;
}

export type RolApi = "SUPERUSUARIO" | "ADMINISTRADOR" | "CIUDADANO";

export type EstadoApi = "PENDIENTE" | "APROBADO" | "RECHAZADO" | "SUSPENDIDO";

export interface UsuarioApi {
  id: number;
  nombre: string;
  email: string;
  rol: RolApi;
  estado?: EstadoApi;
  createdAt?: string;
  debeCambiarPassword?: boolean;
}

export type GeneroApi = "M" | "F" | "X";

export interface RegistroCiudadanoDatos {
  dni: string;
  genero: GeneroApi;
  email: string;
  password: string;
  nombre?: string;
  apellido?: string;
}

export interface EmpleadoDatos {
  nombre: string;
  email: string;
  password: string;
  sectorIds: number[];
}

export interface SectorApi {
  id: number;
  nombre: string;
  tipo?: string;
}

export interface TramiteApi {
  id: number;
  nombre: string;
  descripcion: string;
  costo: string | null;
  publicado: boolean;
  sectorId: number;
  createdAt: string;
  updatedAt: string;
  sector: SectorApi;
  encargado: { id: number; nombre: string };
}

export interface RequisitoApi {
  id: number;
  descripcion: string;
  dondeSeConsigue: string | null;
  costo: string | null;
}

export interface MesaApi {
  id: number;
  nombre: string;
  direccion: string | null;
  localidad: string | null;
  horario: string | null;
  telefono?: string | null;
  email?: string | null;
  esGeneral: boolean;
  sectorId: number | null;
  sector?: { id: number; nombre: string } | null;
}

export interface DatosDeContactoDeMesa {
  horario?: string;
  telefono?: string;
  email?: string;
}

export interface TramiteDetalleApi extends TramiteApi {
  requisitos: RequisitoApi[];
  mesas: { mesaId: number; mesa: MesaApi | null }[];
}

export interface RequisitoDatos {
  descripcion: string;
  dondeSeConsigue?: string;
  costo?: number;
}

export interface TramiteDatos {
  nombre: string;
  descripcion: string;
  costo?: number | null;
  sectorId: number;
  requisitos: RequisitoDatos[];
  mesaIds?: number[];
}

export interface TramitePublicadoApi {
  id: number;
  nombre: string;
}

export interface ConsultasPorTramiteApi {
  tramiteId: number;
  nombre: string | null;
  sector: { id: number; nombre: string } | null;
  cantidad: number;
}

export interface ConsultaSinRespuestaApi {
  id: number;
  textoConsulta: string;
  fecha: string;
}

export interface ConsultaPropiaApi {
  id: number;
  textoConsulta: string;
  encontrado: boolean;
  fecha: string;
  tramite: { id: number; nombre: string } | null;
}

export interface FiltrosDeMetricas {
  desde?: string;
  hasta?: string;
  tramiteId?: number;
}

export interface ResumenDeConsultasApi {
  respuestas: { total: number; encontradas: number; sinRespuesta: number | null };
  aclaraciones: number | null;
}

export interface SatisfaccionApi {
  total: number;
  utiles: number;
  noUtiles: number;
  satisfaccion: number | null;
  porTramite: {
    tramiteId: number;
    nombre: string | null;
    utiles: number;
    noUtiles: number;
    total: number;
    satisfaccion: number | null;
  }[];
}

export interface CantidadPorMotivoApi {
  motivo: string;
  cantidad: number;
}

export interface QuejasPorTramiteApi {
  porTramite: {
    tramiteId: number;
    nombre: string | null;
    noUtiles: number;
    porMotivo: CantidadPorMotivoApi[];
    sinMotivo: number;
  }[];
}

export interface CalificacionApi {
  id: number;
  fecha: string;
  textoConsulta?: string;
  respuesta?: string | null;
  calificacion: number;
  motivoCalificacion: string | null;
  topico?: string | null;
  tramiteId?: number | null;
  tramite?: { id: number; nombre: string | null } | null;
}

export interface ReporteDeCalificacionesApi {
  resumen: {
    total: number;
    utiles: number;
    noUtiles: number;
    satisfaccion: number | null;
    porMotivo: CantidadPorMotivoApi[];
    sinMotivo: number;
    porTopico: { topico: string; cantidad: number }[];
  };
  items: CalificacionApi[];
  total: number;
}

export interface FiltrosDeCalificaciones {
  desde?: string;
  hasta?: string;
  tramiteId?: number;
  calificacion?: number;
  page: number;
  limit: number;
}

export interface DocumentoApi {
  id: number;
  nombre: string;
  tipo: string | null;
  urlExterna: string | null;
  createdAt: string;
}

export interface ArchivoElegido {
  uri: string;
  name: string;
  mimeType: string;
}
