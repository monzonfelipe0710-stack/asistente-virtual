import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";

import { Motion } from "@/constants/theme";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";

const RETRASO_POR_FILA = 50;
const FILAS_CON_RETRASO = 8;
const DURACION_DE_LA_BARRA = 650;

function calcularRetraso(indice: number) {
  return Math.min(indice, FILAS_CON_RETRASO) * RETRASO_POR_FILA;
}

export function Aparecer({
  children,
  indice = 0,
  style,
}: {
  children?: ReactNode;
  indice?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reducirAnimaciones = useReducirAnimaciones();
  const [entrada] = useState(() => new Animated.Value(reducirAnimaciones ? 1 : 0));
  const [retraso] = useState(() => calcularRetraso(indice));

  useEffect(() => {
    if (reducirAnimaciones) {
      entrada.setValue(1);
      return;
    }
    const animacion = Animated.timing(entrada, {
      toValue: 1,
      duration: Motion.duration,
      delay: retraso,
      easing: Easing.bezier(...Motion.bezier),
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [entrada, retraso, reducirAnimaciones]);

  const subida = entrada.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View style={[style, { opacity: entrada, transform: [{ translateY: subida }] }]}>
      {children}
    </Animated.View>
  );
}

export function RellenoQueCrece({
  porcentaje,
  color,
  indice = 0,
  style,
}: {
  porcentaje: number;
  color: string;
  indice?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reducirAnimaciones = useReducirAnimaciones();
  const [entrada] = useState(() => new Animated.Value(reducirAnimaciones ? 1 : 0));
  const [retraso] = useState(() => calcularRetraso(indice) + Motion.duration / 2);

  useEffect(() => {
    if (reducirAnimaciones) {
      entrada.setValue(1);
      return;
    }
    const animacion = Animated.timing(entrada, {
      toValue: 1,
      duration: DURACION_DE_LA_BARRA,
      delay: retraso,
      easing: Easing.bezier(...Motion.bezier),
      useNativeDriver: false,
    });
    animacion.start();
    return () => animacion.stop();
  }, [entrada, retraso, reducirAnimaciones]);

  const ancho = entrada.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${porcentaje}%`] });

  return <Animated.View style={[style, { width: ancho, backgroundColor: color }]} />;
}
