import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, type ReactNode } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AreasSegurasDelMarco } from "@/components/ui/areas-seguras-del-marco";
import { ToastProvider } from "@/components/ui/toast";
import { ArchivosDeFuentes } from "@/constants/theme";
import { AuthProvider } from "@/context/auth";
import { useColors, useColorScheme } from "@/hooks/use-colors";
import { AjustesDeAccesibilidad } from "@/services/ajustes-de-accesibilidad";

SplashScreen.preventAutoHideAsync().catch(() => {});

function usePrepararApp() {
  const C = useColors();
  const [fuentesListas, errorDeFuentes] = useFonts(ArchivosDeFuentes);
  const listo = fuentesListas || errorDeFuentes !== null;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(C.canvas).catch(() => {});
  }, [C.canvas]);

  useEffect(() => {
    if (listo) {
      SplashScreen.hideAsync().catch(() => {});
      if (Platform.OS === "web") {
        document.documentElement.classList.add("app-lista");
      }
    }
  }, [listo]);

  useEffect(() => {
    AjustesDeAccesibilidad.obtenerInstancia().cargar();
  }, []);

  return listo;
}

function Proveedores({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AreasSegurasDelMarco>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </AreasSegurasDelMarco>
    </GestureHandlerRootView>
  );
}

function Rutas() {
  const C = useColors();
  const oscuro = useColorScheme() === "dark";

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.canvas } }}>
        <Stack.Screen name="(ciudadano)" />
        <Stack.Screen name="login" options={{ title: "ChatAP · Iniciar sesión" }} />
        <Stack.Screen name="recuperar" options={{ title: "ChatAP · Recuperar contraseña" }} />
        <Stack.Screen name="restablecer" options={{ title: "ChatAP · Restablecer contraseña" }} />
        <Stack.Screen
          name="cambiar-password"
          options={{ title: "ChatAP · Cambiar contraseña", gestureEnabled: false }}
        />
        <Stack.Screen name="perfil" options={{ title: "ChatAP · Mi perfil" }} />
        <Stack.Screen name="admin" options={{ title: "ChatAP · Administración", gestureEnabled: false }} />
      </Stack>
      <StatusBar style={oscuro ? "light" : "dark"} />
    </>
  );
}

export default function RootLayout() {
  const listo = usePrepararApp();

  if (!listo) {
    return null;
  }

  return (
    <Proveedores>
      <Rutas />
    </Proveedores>
  );
}
