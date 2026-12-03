import { CLAVE_CHATS } from "@/constants/claves-de-almacenamiento";
import type { Almacenamiento } from "@/services/almacenamiento";
import type { Conversacion } from "@/types/chat";

export class RepositorioDeConversaciones {
  constructor(private almacenamiento: Almacenamiento) {}

  cargar(userId: string): Promise<Conversacion[]> {
    return this.almacenamiento.leer<Conversacion[]>(`${CLAVE_CHATS}:${userId}`, []);
  }

  guardar(userId: string, conversaciones: Conversacion[]): Promise<boolean> {
    return this.almacenamiento.escribir(`${CLAVE_CHATS}:${userId}`, conversaciones);
  }
}
