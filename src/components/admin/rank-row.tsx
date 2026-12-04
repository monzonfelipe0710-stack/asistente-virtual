import { StyleSheet, View } from "react-native";

import { Aparecer } from "@/components/ui/aparecer";
import { CountUp } from "@/components/ui/count-up";
import { Text } from "@/components/ui/text";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function RankRow({
  index,
  title,
  subtitle,
  value,
}: {
  index: number;
  title: string;
  subtitle: string;
  value: number;
}) {
  const C = useColors();
  const badgeFg = index < 3 ? C.accentText : C.ink3;

  return (
    <Aparecer indice={index} style={styles.rankRow}>
      <Text style={[styles.rankBadgeText, { color: badgeFg }]}>{index + 1}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.rankTitle, { color: C.ink }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.rankSub, { color: C.ink2 }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <CountUp value={value} style={[styles.rankValue, { color: C.ink2 }]} />
    </Aparecer>
  );
}

const styles = StyleSheet.create({
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    paddingVertical: 6,
  },
  rankBadgeText: {
    ...Type.metaStrong,
    width: 18,
  },
  rankTitle: {
    ...Type.bodyStrong,
  },
  rankSub: {
    ...Type.meta,
    marginTop: 1,
  },
  rankValue: {
    ...Type.metaStrong,
  },
});
