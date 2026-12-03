import { StyleSheet, View } from "react-native";

import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { AnchoEnPorcentaje } from "@/types/calificaciones";

export function Metrica({
  etiqueta,
  valor,
  detalle,
  ancho,
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  ancho: AnchoEnPorcentaje;
}) {
  const C = useColors();
  return (
    <View style={[styles.metrica, { flexBasis: ancho, backgroundColor: C.surface, borderColor: C.border }]}>
      <Text style={[Type.label, { color: C.ink2 }]}>{etiqueta}</Text>
      <Text style={[Type.figure, { color: C.ink }]}>{valor}</Text>
      <Text style={[Type.meta, { color: C.ink3 }]}>{detalle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metrica: {
    flexGrow: 1,
    gap: Spacing[1],
    padding: Spacing[5],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
});
