import { Pressable, StyleSheet } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Radius, Size, Spacing, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function FilaDelMenu({
  icono,
  texto,
  derecha,
  onPress,
}: {
  icono: IconName;
  texto: string;
  derecha?: React.ReactNode;
  onPress: () => void;
}) {
  const C = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={texto}
      style={({ pressed }) => [styles.fila, pressed && { backgroundColor: C.surface2 }]}
    >
      <Icon name={icono} size={22} color={C.accentText} />
      <Text style={[styles.filaTexto, { color: C.accentText, fontWeight: Weight.semibold }]}>
        {texto}
      </Text>
      {derecha}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    paddingHorizontal: Spacing[3],
    minHeight: Size.touch,
    borderRadius: Radius.button,
  },
  filaTexto: {
    flex: 1,
    fontSize: 17,
    lineHeight: 21,
  },
});
