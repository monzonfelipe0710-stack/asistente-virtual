import { StyleSheet } from "react-native";

import { Text } from "./text";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function SectionTitle({ children }: { children: string }) {
  const C = useColors();
  return <Text style={[Type.cardTitle, styles.sectionTitle, { color: C.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  sectionTitle: {
    marginTop: Spacing[8],
    marginBottom: Spacing[1],
  },
});
