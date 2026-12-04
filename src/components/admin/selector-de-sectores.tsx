import { Pressable, StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import type { SectorApi } from "@/types/api";
import { Text } from "@/components/ui/text";
import { Toggle } from "@/components/ui/toggle";
import { Spacing, Type } from "@/constants/theme";

// Lista de sectores con un interruptor cada uno. La usan "Nuevo empleado" y "Editar sectores".
export function SelectorDeSectores({
  sectores,
  elegidos,
  onCambiar,
}: {
  sectores: SectorApi[];
  elegidos: number[];
  onCambiar: (elegidos: number[]) => void;
}) {
  const C = useColors();

  function alternar(id: number) {
    if (elegidos.includes(id)) {
      onCambiar(elegidos.filter((elegido) => elegido !== id));
    } else {
      onCambiar([...elegidos, id]);
    }
  }

  return (
    <View>
      {sectores.map((sector) => (
        <Pressable
          key={sector.id}
          onPress={() => alternar(sector.id)}
          accessibilityRole="switch"
          accessibilityState={{ checked: elegidos.includes(sector.id) }}
          style={styles.fila}
        >
          <Text style={[Type.rowTitle, { color: C.ink, flex: 1 }]}>{sector.nombre}</Text>
          <Toggle value={elegidos.includes(sector.id)} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    minHeight: 48,
  },
});
