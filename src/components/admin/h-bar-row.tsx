import { StyleSheet, View } from "react-native";

import { Aparecer, RellenoQueCrece } from "@/components/ui/aparecer";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function HBarRow({
  label,
  value,
  max,
  color,
  indice = 0,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  indice?: number;
}) {
  const C = useColors();
  const pct = max ? Math.round((value / max) * 100) : 0;

  return (
    <Aparecer indice={indice} style={styles.hbarRow}>
      <Text style={[styles.hbarLabel, { color: C.ink2 }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.hbarTrack, { backgroundColor: C.surface }]}>
        <RellenoQueCrece porcentaje={pct} color={color} indice={indice} style={styles.hbarFill} />
      </View>
      <Text style={[styles.hbarValue, { color: C.ink }]}>{value}</Text>
    </Aparecer>
  );
}

const styles = StyleSheet.create({
  hbarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
  },
  hbarLabel: {
    width: 92,
    fontSize: 13,
    fontWeight: Weight.medium,
  },
  hbarTrack: {
    flex: 1,
    height: 16,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  hbarFill: {
    height: "100%",
    borderRadius: Radius.full,
  },
  hbarValue: {
    width: 26,
    textAlign: "right",
    fontSize: 13,
    fontWeight: Weight.semibold,
  },
});
