import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { toneColor } from "./badge";
import { CountUp } from "./count-up";
import { Icon, type IconName } from "./icon";
import { Text } from "./text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { Tone } from "@/types/tono";

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
  sufijo,
  style,
}: {
  label: string;
  value: number | null;
  sufijo?: string;
  icon?: IconName;
  tone?: Tone;
  hint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const C = useColors();
  const color = toneColor(C, tone);

  return (
    <View
      style={[
        styles.stat,
        {
          backgroundColor: C.surface,
          borderColor: C.border,
        },
        style,
      ]}
    >
      {value === null ? (
        <Text style={[Type.figure, { color: C.ink }]}>—</Text>
      ) : (
        <View style={styles.cifra}>
          <CountUp value={value} style={[Type.figure, { color: C.ink }]} />
          {sufijo ? <Text style={[Type.figure, { color: C.ink }]}>{sufijo}</Text> : null}
        </View>
      )}
      <View style={styles.top}>
        {icon ? <Icon name={icon} size={18} color={color} /> : null}
        <Text style={[Type.label, styles.label, { color: C.ink2 }]}>{label}</Text>
      </View>
      {hint ? <Text style={[styles.hint, { color }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stat: {
    flexGrow: 1,
    flexBasis: "40%",
    gap: 4,
    padding: Spacing[4],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  cifra: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
  },
  label: {
    flexShrink: 1,
  },
  hint: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: Weight.semibold,
  },
});
