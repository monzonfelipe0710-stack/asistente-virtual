import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Text } from "./text";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Motion, Spacing } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

type Push = (message: string) => void;

const ToastContext = createContext<Push>(() => {});
// El aviso actual, para que una hoja abierta lo pueda dibujar dentro de su propia capa.
const EstadoDelAviso = createContext<{ message: string; visible: boolean }>({ message: "", visible: false });

export function useToast(): Push {
  return useContext(ToastContext);
}

const LIFETIME_MS = 2200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const push = useCallback<Push>((next) => {
    setMessage(next);
    setVisible(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), LIFETIME_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={push}>
      <EstadoDelAviso.Provider value={{ message, visible }}>
        {children}
        <ToastPill message={message} visible={visible} />
      </EstadoDelAviso.Provider>
    </ToastContext.Provider>
  );
}

// Las hojas (BottomSheet) se abren en un Modal nativo que queda encima de todo, y tapaban el aviso.
// Cada hoja abierta lo dibuja también dentro de su capa, en el mismo lugar.
export function AvisoDentroDeLaHoja() {
  const { message, visible } = useContext(EstadoDelAviso);
  return <ToastPill message={message} visible={visible} />;
}

// Siempre abajo, a la misma altura con o sin hoja abierta (justo arriba de los botones de una hoja).
function ToastPill({ message, visible }: { message: string; visible: boolean }) {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(enter, {
      toValue: visible ? 1 : 0,
      duration: Motion.duration,
      easing: Easing.bezier(...Motion.bezier),
      useNativeDriver: true,
    }).start();
  }, [visible, enter]);

  if (!message) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { bottom: insets.bottom + 92 }]}
      accessibilityLiveRegion="polite"
    >
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: C.ink,
            opacity: enter,
            transform: [
              { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
            ],
          },
        ]}
      >
        <Text style={[styles.message, { color: C.canvas }]} numberOfLines={2}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: Spacing[6],
    right: Spacing[6],
    alignItems: "center",
    zIndex: 90,
  },
  pill: {
    paddingHorizontal: Spacing[4],
    paddingVertical: 10,
    borderRadius: 999,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    textAlign: "center",
  },
});
