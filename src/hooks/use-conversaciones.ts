import { useChatActivo, useListaDeChats } from "@/hooks/use-contexto-de-chat";
import type {
  EdicionDeConversaciones,
  ListaDeConversaciones,
  NavegacionDeChats,
} from "@/types/chat";

export function useListaDeConversaciones(): ListaDeConversaciones {
  return useListaDeChats();
}

export function useNavegacionDeChats(): NavegacionDeChats {
  return useChatActivo();
}

export function useEdicionDeConversaciones(): EdicionDeConversaciones {
  return useChatActivo();
}
