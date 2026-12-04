import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Icon, type IconName } from "./icon";
import { Text } from "./text";
import { Radius, Size, Spacing, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dangerFill";

export function Btn({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  icon,
  disabled = false,
  loading = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: "lg" | "md";
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const C = useColors();

  function colors(): { fg: string; bg: string; border: string } {
    if (disabled) return { fg: C.ink3, bg: C.surface2, border: C.surface2 };
    switch (variant) {
      case "primary":
        return { fg: C.onAccent, bg: C.accent, border: C.accent };
      case "secondary":
        return { fg: C.ink, bg: "transparent", border: C.borderStrong };
      case "ghost":
        return { fg: C.accentText, bg: "transparent", border: "transparent" };
      case "danger":
        return { fg: C.danger, bg: "transparent", border: C.danger };
      case "dangerFill":
        return { fg: C.onDangerFill, bg: C.dangerFill, border: C.dangerFill };
    }
  }

  const { fg, bg, border } = colors();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.btn,
        {
          minHeight: size === "md" ? Size.buttonCompact : Size.button,
          backgroundColor: bg,
          borderColor: border,
          opacity: pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon !== undefined && <Icon name={icon} size={20} color={fg} />}
          <Text
            style={{
              flexShrink: 1,
              fontSize: 17,
              lineHeight: 21,
              fontWeight: Weight.semibold,
              color: fg,
              textAlign: "center",
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing[2],
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
    borderRadius: Radius.button,
    borderWidth: 1,
  },
});
