import { StyleSheet, View } from "react-native";

import { Aparecer, RellenoQueCrece } from "@/components/ui/aparecer";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { FilaDeDesglose } from "@/types/calificaciones";

export function Desglose({
  titulo,
  filas,
  vacio,
  ancho,
}: {
  titulo: string;
  filas: FilaDeDesglose[];
  vacio: string;
  ancho: boolean;
}) {
  const C = useColors();
  let maximo = 0;
  for (const fila of filas) {
    if (fila.cantidad > maximo) maximo = fila.cantidad;
  }

  return (
    <View
      style={[
        styles.tarjeta,
        styles.desglose,
        { backgroundColor: C.surface, borderColor: C.border },
        ancho ? styles.mitad : null,
      ]}
    >
      <Text style={[Type.cardTitle, { color: C.ink }]}>{titulo}</Text>
      {filas.length === 0 ? (
        <Text style={[Type.meta, { color: C.ink3 }]}>{vacio}</Text>
      ) : (
        filas.map((fila, i) => {
          const porcentaje = maximo > 0 ? (fila.cantidad / maximo) * 100 : 0;
          return (
            <Aparecer key={fila.nombre} indice={i} style={styles.desgloseFila}>
              <View style={styles.desgloseTexto}>
                <Text style={[Type.meta, { color: C.ink, flexShrink: 1 }]} numberOfLines={2}>
                  {fila.nombre}
                </Text>
                <Text style={[Type.metaStrong, { color: C.ink, fontWeight: Weight.bold }]}>{fila.cantidad}</Text>
              </View>
              <View style={[styles.pista, { backgroundColor: C.surface2 }]}>
                <RellenoQueCrece porcentaje={porcentaje} color={C.accent} indice={i} style={styles.relleno} />
              </View>
            </Aparecer>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  mitad: {
    flex: 1,
    minWidth: 0,
  },
  desglose: {
    gap: Spacing[4],
    padding: Spacing[5],
  },
  desgloseFila: {
    gap: Spacing[1],
  },
  desgloseTexto: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing[3],
  },
  pista: {
    height: 8,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  relleno: {
    height: "100%",
    borderRadius: Radius.full,
  },
});
