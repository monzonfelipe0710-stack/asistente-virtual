import { Drawer, type DrawerContentComponentProps } from "expo-router/drawer";
import { useState } from "react";
import { useWindowDimensions } from "react-native";

import { cerrarMenu, MenuLateral, type SeccionDeMenu } from "@/components/menu/menu-lateral";
import { ListaDeChats } from "@/components/menu/lista-de-chats";
import { opcionesDelMenu } from "@/constants/opciones-del-menu";
import { PieCiudadano } from "@/components/menu/pie-ciudadano";
import { VentanaAccesibilidad } from "@/components/menu/ventana-accesibilidad";
import { useSesionActual } from "@/hooks/use-sesion";
import { ChatProvider } from "@/context/chat";
import { useNavegacionDeChats } from "@/hooks/use-conversaciones";
import { useColors } from "@/hooks/use-colors";

function MenuCiudadano({
  drawer,
  abrirAccesibilidad,
}: {
  drawer: DrawerContentComponentProps;
  abrirAccesibilidad: () => void;
}) {
  const { nuevoChat } = useNavegacionDeChats();
  const { user } = useSesionActual();
  const secciones: SeccionDeMenu[] = [
    {
      items: [
        {
          titulo: "Accesibilidad",
          icono: "access",
          onPress: () => cerrarMenu(drawer, abrirAccesibilidad),
        },
      ],
    },
  ];

  return (
    <MenuLateral
      drawer={drawer}
      nombre="ChatAP"
      descripcion="Subsecretaría de Recursos Humanos"
      secciones={secciones}
      contenidoDesplazable={user ? <ListaDeChats drawer={drawer} /> : undefined}
      acciones={[
        {
          titulo: "Nuevo chat",
          icono: "plus",
          onPress: () =>
            cerrarMenu(drawer, () => {
              nuevoChat();
              drawer.navigation.navigate("index");
            }),
        },
      ]}
    >
      <PieCiudadano drawer={drawer} />
    </MenuLateral>
  );
}

export default function LayoutCiudadano() {
  const C = useColors();
  const { width } = useWindowDimensions();
  const [accesibilidadAbierta, setAccesibilidadAbierta] = useState(false);

  return (
    <ChatProvider>
      <Drawer
        drawerContent={(drawer) => (
          <MenuCiudadano drawer={drawer} abrirAccesibilidad={() => setAccesibilidadAbierta(true)} />
        )}
        screenOptions={{ ...opcionesDelMenu(C, width), headerShown: false }}
      >
        <Drawer.Screen name="index" options={{ title: "ChatAP · Asistente virtual de trámites" }} />
        <Drawer.Screen name="descargas" options={{ title: "ChatAP · Descargas" }} />
        <Drawer.Screen name="chats" options={{ title: "ChatAP · Chats" }} />
      </Drawer>
      <VentanaAccesibilidad open={accesibilidadAbierta} onClose={() => setAccesibilidadAbierta(false)} />
    </ChatProvider>
  );
}
