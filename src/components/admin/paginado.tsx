import { StyleSheet, View } from "react-native";

import { Btn } from "@/components/ui/btn";
import { Text } from "@/components/ui/text";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function Paginado({
  pagina,
  paginas,
  cargando,
  onIrA,
}: {
  pagina: number;
  paginas: number;
  cargando: boolean;
  onIrA: (pagina: number) => void;
}) {
  const C = useColors();
  return (
    <View style={[styles.paginado, { borderTopColor: C.border }]}>
      <Text style={[Type.meta, { color: C.ink2 }]}>{`Página ${pagina} de ${paginas}`}</Text>
      <View style={styles.paginadoBotones}>
        <Btn
          label="Anterior"
          variant="secondary"
          size="md"
          onPress={() => onIrA(Math.max(1, pagina - 1))}
          disabled={cargando || pagina <= 1}
        />
        <Btn
          label="Siguiente"
          variant="secondary"
          size="md"
          onPress={() => onIrA(Math.min(paginas, pagina + 1))}
          disabled={cargando || pagina >= paginas}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paginado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[3],
    padding: Spacing[5],
    borderTopWidth: 1,
  },
  paginadoBotones: {
    flexDirection: "row",
    gap: Spacing[2],
  },
});
