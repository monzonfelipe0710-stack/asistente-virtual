import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { Spacing } from "@/constants/theme";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { useChatActivo } from "@/hooks/use-contexto-de-chat";
import { useListaDeConversaciones } from "@/hooks/use-conversaciones";
import type { Conversacion } from "@/types/chat";
import { ChatsConOpciones } from "@/components/menu/chats-con-opciones";
import { PantallaConEncabezadoFlotante } from "@/components/menu/encabezado";

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function filtrarPorNombre(conversaciones: Conversacion[], busqueda: string) {
  const textoBuscado = normalizar(busqueda);
  if (textoBuscado === "") return conversaciones;
  return conversaciones.filter((conversacion) => normalizar(conversacion.titulo).includes(textoBuscado));
}

export default function Chats() {
  const router = useRouter();
  const { conversaciones } = useListaDeConversaciones();
  const { abrir } = useChatActivo();
  const [busqueda, setBusqueda] = useState("");

  const filtradas = useMemo(() => filtrarPorNombre(conversaciones, busqueda), [conversaciones, busqueda]);
  const textoVacio = busqueda.trim() ? "No hay chats con ese nombre." : "Todavía no hay chats.";

  function abrirChat(id: string) {
    abrir(id);
    router.navigate("/");
  }

  return (
    // El título va en el contenido y no en el encabezado flotante, así se desplaza con la lista.
    <PantallaConEncabezadoFlotante>
      <Screen>
        <PageHeader
          title="Chats"
          description={conversaciones.length === 1 ? "1 chat guardado." : `${conversaciones.length} chats guardados.`}
        />

        <SearchInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar chats por nombre"
          autoCapitalize="none"
          accessibilityLabel="Buscar chats por nombre"
        />

        <View style={{ marginTop: Spacing[3] }}>
          <ChatsConOpciones conversaciones={filtradas} onAbrir={abrirChat} textoVacio={textoVacio} />
        </View>
      </Screen>
    </PantallaConEncabezadoFlotante>
  );
}

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
