import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Easing,
  Modal as RNModal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";

import { Icon, type IconName } from "./icon";
import { Text } from "./text";
import { Motion, Radius, SombraDeMenu, Spacing, Weight } from "@/constants/theme";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";
import { useColors } from "@/hooks/use-colors";

export interface Ancla {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OpcionDeMenu {
  texto: string;
  icono: IconName;
  onPress: () => void;
  peligro?: boolean;
}

const ES_IOS = Platform.OS === "ios";

export function MenuEmergente({
  ancla,
  opciones,
  onClose,
  compacto = false,
}: {
  ancla: Ancla | null;
  opciones: OpcionDeMenu[];
  onClose: () => void;
  compacto?: boolean;
}) {
  const C = useColors();
  const { height } = useWindowDimensions();
  const reducirAnimaciones = useReducirAnimaciones();
  const [entrada] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!ancla) return;
    entrada.setValue(0);
    Animated.timing(entrada, {
      toValue: 1,
      duration: reducirAnimaciones ? 0 : Motion.duration,
      easing: Easing.bezier(...Motion.bezier),
      useNativeDriver: true,
    }).start();
  }, [ancla, entrada, reducirAnimaciones]);

  let tarjeta: ReactNode = null;
  if (ancla !== null) {
    let altoDeFila = 52;
    if (compacto) {
      altoDeFila = 46;
    }
    const cantidadDeSeparadores = opciones.length - 1;
    const altoTotal = opciones.length * altoDeFila + cantidadDeSeparadores;
    const bordeInferiorDelAncla = ancla.y + ancla.height;
    const entraDebajo = bordeInferiorDelAncla + altoTotal + Spacing[4] < height;
    const debajo = compacto && entraDebajo;

    let left = ancla.x;
    let width = ancla.width;
    if (compacto) {
      left = ancla.x + Spacing[4];
      width = Math.min(ancla.width - Spacing[6], 236);
    }

    let posicionVertical: ViewStyle;
    let transformOrigin: string;
    if (debajo) {
      posicionVertical = { top: bordeInferiorDelAncla + Spacing[1] };
      transformOrigin = "top left";
    } else {
      posicionVertical = { bottom: height - ancla.y + Spacing[2] };
      transformOrigin = "bottom left";
    }

    tarjeta = (
      <Animated.View
        accessibilityRole="menu"
        style={[
          styles.tarjeta,
          SombraDeMenu,
          posicionVertical,
          {
            left,
            width,
            backgroundColor: C.surface,
            borderColor: C.borderStrong,
            borderRadius: ES_IOS ? Radius.button : 10,
            opacity: entrada,
            transformOrigin,
            transform: [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          },
        ]}
      >
        {opciones.map((opcion, indice) => {
          const color = opcion.peligro ? C.danger : C.ink;
          return (
            <View key={opcion.texto}>
              {indice > 0 && <View style={[styles.separador, { backgroundColor: C.border }]} />}
              <Pressable
                onPress={opcion.onPress}
                accessibilityRole="menuitem"
                style={({ pressed }) => [
                  styles.fila,
                  { flexDirection: ES_IOS ? "row" : "row-reverse", minHeight: altoDeFila },
                  pressed && { backgroundColor: C.surface2 },
                ]}
              >
                <Text style={[styles.texto, compacto && styles.textoCompacto, { color }]} numberOfLines={1}>
                  {opcion.texto}
                </Text>
                <Icon name={opcion.icono} size={22} color={color} />
              </Pressable>
            </View>
          );
        })}
      </Animated.View>
    );
  }

  return (
    <RNModal visible={ancla !== null} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Cerrar menú"
      />

      {tarjeta}
    </RNModal>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    position: "absolute",
    borderWidth: 1,
    overflow: "hidden",
  },
  fila: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing[3],
    paddingHorizontal: Spacing[4],
  },
  texto: {
    flex: 1,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: Weight.medium,
  },
  textoCompacto: {
    fontSize: 16,
    lineHeight: 20,
  },
  separador: {
    height: 1,
  },
});
