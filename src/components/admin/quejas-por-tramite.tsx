import { StyleSheet, View } from "react-native";

import { Aparecer, RellenoQueCrece } from "@/components/ui/aparecer";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { QuejasPorTramiteApi } from "@/types/api";
import { textosDeMotivos } from "@/utils/quejas";

export function QuejasPorTramite({ quejas, ancho }: { quejas: QuejasPorTramiteApi["porTramite"]; ancho: boolean }) {
  const C = useColors();
  let maximo = 1;
  if (quejas.length > 0) {
    maximo = Math.max(1, quejas[0].noUtiles);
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
      <Text style={[Type.cardTitle, { color: C.ink }]}>Quejas por trámite</Text>
      {quejas.length === 0 ? (
        <Text style={[Type.meta, { color: C.ink3 }]}>Tus trámites no tienen quejas en este período.</Text>
      ) : (
        quejas.map((queja, i) => {
          const motivos = textosDeMotivos(queja);
          const porcentaje = (queja.noUtiles / maximo) * 100;
          return (
            <Aparecer key={queja.tramiteId} indice={i} style={styles.desgloseFila}>
              <View style={styles.desgloseTexto}>
                <Text style={[Type.meta, { color: C.ink, flexShrink: 1 }]} numberOfLines={2}>
                  {queja.nombre ?? `Trámite #${queja.tramiteId}`}
                </Text>
                <Text style={[Type.metaStrong, { color: C.ink, fontWeight: Weight.bold }]}>{queja.noUtiles}</Text>
              </View>
              <View style={[styles.pista, { backgroundColor: C.surface2 }]}>
                <RellenoQueCrece porcentaje={porcentaje} color={C.bad} indice={i} style={styles.relleno} />
              </View>
              {motivos.length > 0 && <Text style={[Type.meta, { color: C.ink3 }]}>{motivos.join(" · ")}</Text>}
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
