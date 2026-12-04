import type { DrawerContentComponentProps } from "expo-router/drawer";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View, type ViewInstance } from "react-native";

import { DialogoCerrarSesion } from "./dialogo-cerrar-sesion";
import { cerrarMenu } from "./menu-lateral";
import { FilaDelMenu } from "./fila-del-menu";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { MenuEmergente, type Ancla, type OpcionDeMenu } from "@/components/ui/menu-emergente";
import { Text } from "@/components/ui/text";
import { Radius, Size, Spacing, Weight } from "@/constants/theme";
import { useAuth } from "@/hooks/use-contexto-de-auth";
import { useColors } from "@/hooks/use-colors";
import { usePermisos } from "@/hooks/use-permisos";

export function PieAdmin({ drawer }: { drawer: DrawerContentComponentProps }) {
  const C = useColors();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { role } = usePermisos();
  const tarjeta = useRef<ViewInstance>(null);
  const [ancla, setAncla] = useState<Ancla | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  async function cerrarSesion() {
    router.replace("/");
    await logout();
  }

  function abrir() {
    tarjeta.current?.measureInWindow((x, y, width, height) => setAncla({ x, y, width, height }));
  }

  function ir(ruta: "/" | "/perfil") {
    setAncla(null);
    cerrarMenu(drawer, () => {
      if (ruta === "/") {
        router.replace("/");
      } else {
        router.push("/perfil");
      }
    });
  }

  // Las mismas opciones, en el mismo lugar, que la tarjeta de la cuenta del menú del chat.
  const opciones: OpcionDeMenu[] = [
    { texto: "Mi perfil", icono: "user", onPress: () => ir("/perfil") },
    { texto: "Ir al asistente", icono: "chat", onPress: () => ir("/") },
    {
      texto: "Cerrar sesión",
      icono: "logout",
      onPress: () => {
        setAncla(null);
        setConfirmando(true);
      },
      peligro: true,
    },
  ];

  return (
    <>
      <FilaDelMenu
        icono="chat"
        texto="Ir al asistente"
        onPress={() => cerrarMenu(drawer, () => router.replace("/"))}
        derecha={<Icon name="chevronRight" size={20} color={C.accentText} />}
      />

      {user !== null && (
        <View ref={tarjeta} style={[styles.cuenta, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Avatar name={user.name || user.email} />
          <View style={styles.texto}>
            <Text style={[styles.nombre, { color: C.ink }]} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={[styles.rol, { color: C.ink2 }]} numberOfLines={1}>
              {role}
            </Text>
          </View>
          <Pressable
            onPress={abrir}
            accessibilityRole="button"
            accessibilityLabel={`Opciones de la cuenta de ${user.name}`}
            accessibilityState={{ expanded: ancla !== null }}
            style={({ pressed }) => [styles.mas, pressed && { backgroundColor: C.surface2 }]}
          >
            <Icon name="more" size={24} color={C.ink} />
          </Pressable>
        </View>
      )}

      <MenuEmergente ancla={ancla} opciones={opciones} onClose={() => setAncla(null)} />

      <DialogoCerrarSesion
        open={confirmando}
        onClose={() => setConfirmando(false)}
        onConfirmar={cerrarSesion}
      />
    </>
  );
}

const styles = StyleSheet.create({
  cuenta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: Spacing[3],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  texto: {
    flex: 1,
    minWidth: 0,
  },
  nombre: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: Weight.semibold,
  },
  rol: {
    fontSize: 14,
    lineHeight: 18,
  },
  mas: {
    width: Size.touch,
    height: Size.touch,
    marginRight: -Spacing[2],
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
