import type { DrawerContentComponentProps } from "expo-router/drawer";
import { DrawerActions } from "expo-router/react-navigation";
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatBotAvatar } from "@/components/avatar/chat-bot-avatar";
import { Btn } from "@/components/ui/btn";
import { Desvanecido } from "@/components/ui/desvanecido";
import { Icon, type IconName } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { type Palette } from "@/constants/paletas";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { vibrarSuave } from "@/services/haptica";

// Alto del difuminado de arriba: lo bastante largo para que un ítem (52 px) se disuelva de a poco
// en vez de cortarse en el borde. Quieto no se muestra, para no tapar el primero, y aparece entero
// en los primeros píxeles de desplazamiento: a medias, el borde cortado se ve por transparencia.
const ALTO_DEL_DIFUMINADO = Spacing[10];
const DESPLAZAMIENTO_PARA_DIFUMINAR = Spacing[3];

export interface ItemDeMenu {
  pantalla?: string;
  onPress?: () => void;
  titulo: string;
  icono: IconName;
}

// Las secciones se separan con una línea; el título solo identifica la sección.
export interface SeccionDeMenu {
  titulo?: string;
  items: ItemDeMenu[];
}

function obtenerColorDeFondo(C: Palette, activo: boolean, pressed: boolean) {
  if (activo) return C.activeBg;
  if (pressed) return C.surface2;
  return "transparent";
}

export function MenuLateral({
  drawer,
  nombre,
  descripcion,
  secciones,
  acciones = [],
  contenidoDesplazable,
  children,
}: {
  drawer: DrawerContentComponentProps;
  nombre: string;
  descripcion: string;
  secciones: SeccionDeMenu[];
  acciones?: { titulo: string; icono: IconName; onPress: () => void }[];
  contenidoDesplazable?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const pantallaActiva = drawer.state.routes[drawer.state.index].name;
  const abierto = drawer.state.history?.some((entrada) => entrada.type === "drawer") === true;
  const estabaAbierto = useRef(abierto);
  const [desplazamiento] = useState(() => new Animated.Value(0));
  const opacidadDelDifuminado = desplazamiento.interpolate({
    inputRange: [0, DESPLAZAMIENTO_PARA_DIFUMINAR],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  useEffect(() => {
    if (abierto !== estabaAbierto.current) vibrarSuave();
    estabaAbierto.current = abierto;
  }, [abierto]);

  function tocarItem(item: ItemDeMenu) {
    if (item.onPress) {
      item.onPress();
      return;
    }
    if (item.pantalla) {
      drawer.navigation.navigate(item.pantalla);
    }
  }

  const listaDeAcciones = acciones.map((accion) => (
    <View key={accion.titulo} style={styles.accion}>
      <Btn
        label={accion.titulo}
        icon={accion.icono}
        variant="secondary"
        size="md"
        onPress={accion.onPress}
      />
    </View>
  ));

  const listaDeSecciones = secciones.map((seccion, indice) => (
    <View key={seccion.titulo ?? indice}>
      {indice > 0 && <View style={[styles.separador, { backgroundColor: C.border }]} />}

      <View style={styles.items}>
        {seccion.items.map((item) => {
          const activo = item.pantalla !== undefined && item.pantalla === pantallaActiva;
          return (
            <Pressable
              key={item.titulo}
              onPress={() => tocarItem(item)}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: activo }}
              style={({ pressed }) => [
                styles.fila,
                {
                  backgroundColor: obtenerColorDeFondo(C, activo, pressed),
                  borderColor: activo ? C.accent : "transparent",
                },
              ]}
            >
              <Icon name={item.icono} size={22} color={activo ? C.activeInk : C.ink} />
              <Text
                style={[
                  styles.filaTexto,
                  {
                    color: activo ? C.activeInk : C.ink,
                    fontWeight: activo ? Weight.bold : Weight.medium,
                  },
                ]}
                numberOfLines={1}
              >
                {item.titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  ));

  const zonaDesplazable = (
    <View style={styles.secciones}>
      <Animated.ScrollView
        contentContainerStyle={styles.desplazable}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: desplazamiento } } }], {
          useNativeDriver: Platform.OS !== "web",
        })}
      >
        {contenidoDesplazable ? (
          contenidoDesplazable
        ) : (
          <>
            {listaDeAcciones}
            {listaDeSecciones}
          </>
        )}
      </Animated.ScrollView>
      <Animated.View style={[styles.difuminadoArriba, { opacity: opacidadDelDifuminado }]}>
        <Desvanecido alto={ALTO_DEL_DIFUMINADO} solido={DESPLAZAMIENTO_PARA_DIFUMINAR / ALTO_DEL_DIFUMINADO} />
      </Animated.View>
      <Desvanecido alto={Spacing[5]} lado="abajo" />
    </View>
  );

  return (
    <View
      style={[
        styles.menu,
        { paddingTop: insets.top + Spacing[2], paddingBottom: Math.max(insets.bottom - Spacing[2], Spacing[1]) },
      ]}
    >
      <View style={styles.marca}>
        <ChatBotAvatar size={44} static />
        <View style={styles.marcaTexto}>
          <Text style={[Type.cardTitle, { color: C.ink }]}>{nombre}</Text>
          <Text style={[Type.meta, { color: C.ink2 }]}>{descripcion}</Text>
        </View>
      </View>

      {contenidoDesplazable ? (
        <>
          <View>
            {listaDeAcciones}
            {listaDeSecciones}
          </View>
          {zonaDesplazable}
        </>
      ) : (
        zonaDesplazable
      )}

      <View style={styles.pie}>{children}</View>
    </View>
  );
}

export function cerrarMenu(drawer: DrawerContentComponentProps, despues?: () => void) {
  drawer.navigation.dispatch(DrawerActions.closeDrawer());
  despues?.();
}

const styles = StyleSheet.create({
  menu: {
    flex: 1,
    paddingHorizontal: Spacing[3],
  },
  marca: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    paddingLeft: 8,
    paddingRight: Spacing[2],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[2],
  },
  marcaTexto: {
    flex: 1,
    minWidth: 0,
  },
  accion: {
    marginTop: Spacing[3],
    marginBottom: Spacing[2],
    paddingHorizontal: Spacing[2],
  },
  desplazable: {
    paddingTop: Spacing[2],
    paddingBottom: Spacing[5],
  },
  secciones: {
    flex: 1,
    marginTop: Spacing[1],
  },
  difuminadoArriba: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: ALTO_DEL_DIFUMINADO,
    pointerEvents: "none",
  },
  separador: {
    height: 1,
    marginVertical: Spacing[3],
    marginHorizontal: Spacing[2],
  },
  items: {
    gap: 2,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    minHeight: 52,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  filaTexto: {
    flex: 1,
    fontSize: 17,
    lineHeight: 21,
  },
  pie: {
    gap: Spacing[2],
    marginTop: Spacing[2],
    paddingTop: Spacing[3],
  },
});
