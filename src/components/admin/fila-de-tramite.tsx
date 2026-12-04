import { StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Row } from "@/components/ui/row";
import { Text } from "@/components/ui/text";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { TramiteApi } from "@/types/api";
import { formatDate } from "@/utils/date";
import { armarDetalleDeFila } from "@/utils/tramites-de-lista";

export function FilaTramite({
  tramite,
  soloMios,
  onPress,
  ultima,
}: {
  tramite: TramiteApi;
  soloMios: boolean;
  onPress: () => void;
  ultima: boolean;
}) {
  const C = useColors();
  return (
    <Row
      onPress={onPress}
      accessibilityLabel={`Ver ${tramite.nombre}`}
      style={{ paddingVertical: 14, borderBottomWidth: ultima ? 0 : 1 }}
    >
      <View style={styles.linea}>
        <View style={styles.cuerpo}>
          <Text style={[Type.rowTitle, { color: C.ink }]} numberOfLines={2}>
            {tramite.nombre}
          </Text>
          {tramite.descripcion !== "" && (
            <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
              {tramite.descripcion}
            </Text>
          )}
          <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
            {armarDetalleDeFila(tramite, soloMios)}
          </Text>
          <View style={styles.etiquetas}>
            <Badge
              label={tramite.publicado ? "Aceptado" : "Sin aceptar"}
              tone={tramite.publicado ? "ok" : "muted"}
            />
            <Text style={[Type.meta, { color: C.ink3 }]}>{formatDate(tramite.updatedAt)}</Text>
          </View>
        </View>
        <Icon name="chevronRight" size={20} color={C.ink2} />
      </View>
    </Row>
  );
}

const styles = StyleSheet.create({
  linea: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[4],
  },
  cuerpo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  etiquetas: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing[2],
    marginTop: 4,
  },
});
