import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type } from "@/constants/theme";
import { useSesionActual } from "@/hooks/use-sesion";
import { useColors } from "@/hooks/use-colors";
import { useSugerenciaDescartada } from "@/hooks/use-sugerencia-descartada";

export function SugerenciaDeIngreso() {
  const C = useColors();
  const router = useRouter();
  const { user, loading } = useSesionActual();
  const { descartada, descartar } = useSugerenciaDescartada();

  if (loading || user || descartada !== false) return null;

  return (
    <View style={styles.contenedor}>
      <View style={[styles.tarjeta, { backgroundColor: C.surface, borderColor: C.border }]}>
        <View style={styles.cabecera}>
          <View style={[styles.icono, { backgroundColor: C.activeBg, borderColor: C.accent }]}>
            <Icon name="user" size={22} color={C.accentText} />
          </View>
          <View style={styles.texto}>
            <Text style={[Type.rowTitle, { color: C.ink }]}>¿Sos personal de la Provincia?</Text>
            <Text style={[Type.meta, { color: C.ink2 }]}>
              Ingresá con tu cuenta para usar el panel interno.
            </Text>
          </View>
          <Pressable
            onPress={descartar}
            accessibilityRole="button"
            accessibilityLabel="Descartar sugerencia"
            hitSlop={8}
            style={({ pressed }) => [styles.cerrar, pressed && { backgroundColor: C.surface2 }]}
          >
            <Icon name="close" size={20} color={C.ink2} />
          </Pressable>
        </View>
        <Btn label="Ingresar" size="md" variant="secondary" onPress={() => router.push("/login")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[2],
    paddingBottom: Spacing[2],
  },
  tarjeta: {
    gap: Spacing[3],
    padding: Spacing[4],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  cabecera: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing[3],
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radius.xl,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  texto: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cerrar: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
