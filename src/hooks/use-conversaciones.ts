import { useConversacion } from "@/hooks/use-contexto-de-chat";
import type {
  EdicionDeConversaciones,
  ListaDeConversaciones,
  NavegacionDeChats,
} from "@/types/chat";

export function useListaDeConversaciones(): ListaDeConversaciones {
  return useConversacion();
}

export function useNavegacionDeChats(): NavegacionDeChats {
  return useConversacion();
}

export function useEdicionDeConversaciones(): EdicionDeConversaciones {
  return useConversacion();
}
