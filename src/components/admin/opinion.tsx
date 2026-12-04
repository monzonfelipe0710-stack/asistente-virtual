import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Aparecer } from "@/components/ui/aparecer";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { OpinionVista } from "@/types/calificaciones";

export const Opinion = memo(function Opinion({
  opinion,
  abierta,
  indice,
  onAlternar,
}: {
  opinion: OpinionVista;
  abierta: boolean;
  indice: number;
  onAlternar: (id: number) => void;
}) {
  const C = useColors();
  const tieneRespuesta = opinion.respuesta !== "";
  const tieneMotivo = opinion.motivo !== "";
  const tieneTopico = opinion.topico !== "";
  const muestraTramiteId = opinion.tramiteId !== null;
  const tieneDatos = tieneMotivo || tieneTopico || muestraTramiteId;

  return (
    <Aparecer
      indice={indice}
      style={[styles.opinion, indice > 0 ? { borderTopWidth: 1, borderTopColor: C.border } : null]}
    >
      <View style={styles.opinionCabecera}>
        <Text style={[Type.meta, { color: C.ink3 }]}>{opinion.fecha}</Text>
        <Badge label={opinion.esUtil ? "Útil" : "No útil"} tone={opinion.esUtil ? "ok" : "bad"} />
      </View>
      <Text style={[Type.bodyStrong, { color: C.ink }]}>{opinion.titulo}</Text>
      {tieneRespuesta && (
        <>
          <Pressable
            onPress={() => onAlternar(opinion.id)}
            accessibilityRole="button"
            accessibilityState={{ expanded: abierta }}
            style={styles.verRespuesta}
          >
            <Icon name={abierta ? "chevronDown" : "chevronRight"} size={18} color={C.accentText} />
            <Text style={[Type.metaStrong, { color: C.accentText }]}>
              {abierta ? "Ocultar respuesta" : "Ver respuesta"}
            </Text>
          </Pressable>
          {abierta && <Text style={[Type.meta, { color: C.ink2 }]}>{opinion.respuesta}</Text>}
        </>
      )}
      {tieneDatos && (
        <View style={styles.opinionDatos}>
          {tieneMotivo && <Text style={[Type.meta, { color: C.ink3 }]}>{`Motivo: ${opinion.motivo}`}</Text>}
          {tieneTopico && <Text style={[Type.meta, { color: C.ink3 }]}>{`Tópico: ${opinion.topico}`}</Text>}
          {muestraTramiteId && <Text style={[Type.meta, { color: C.ink3 }]}>{`Trámite #${opinion.tramiteId}`}</Text>}
        </View>
      )}
    </Aparecer>
  );
});

const styles = StyleSheet.create({
  opinion: {
    gap: Spacing[2],
    padding: Spacing[5],
  },
  opinionCabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[2],
  },
  verRespuesta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: Spacing[1],
    minHeight: 44,
  },
  opinionDatos: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: Spacing[4],
    rowGap: Spacing[1],
  },
});
