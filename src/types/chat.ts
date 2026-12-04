type MessageType = "bot" | "user";

export interface ChatMessage {
  id: number;
  type: MessageType;
  text: string;
  timestamp: string;
  tipo?: "respuesta" | "aclaracion" | "conversacion";
  // Solo en las respuestas del asistente que el server registró y se pueden calificar.
  consultaId?: number | null;
  calificarToken?: string | null;
  calificacion?: 0 | 1 | null;
}

export interface Conversacion {
  id: string;
  titulo: string;
  actualizada: string;
  mensajes: ChatMessage[];
  fijada?: boolean;
}

export interface ListaDeConversaciones {
  conversaciones: Conversacion[];
}

export interface ConversacionActiva {
  activa: string;
}

export interface NavegacionDeChats {
  nuevoChat: () => void;
  abrir: (id: string) => void;
}

export interface EdicionDeConversaciones {
  eliminar: (id: string) => void;
  renombrar: (id: string, titulo: string) => void;
  alternarFijada: (id: string) => void;
}

export interface PersistenciaDeChat {
  guardar: (id: string, mensajes: ChatMessage[]) => void;
  obtener: (id: string) => Conversacion | undefined;
}

export interface ChatActivo
  extends ConversacionActiva,
    NavegacionDeChats,
    EdicionDeConversaciones,
    PersistenciaDeChat {}

export interface ChatValue extends ListaDeConversaciones, ChatActivo {}
