import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { Spacing } from "@/tema/theme";
import { PageHeader } from "@/componentes/ui/PageHeader";
import { Screen } from "@/componentes/ui/Screen";
import { SearchInput } from "@/componentes/ui/SearchInput";
import { useConversacion, type Conversacion } from "@/estado/ChatContext";
import { ChatsConOpciones } from "@/componentes/menu/ChatsConOpciones";
import { PantallaConEncabezadoFlotante } from "@/componentes/menu/Encabezado";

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
  const { conversaciones, abrir } = useConversacion();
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
