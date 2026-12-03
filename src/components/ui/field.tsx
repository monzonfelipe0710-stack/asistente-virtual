import { StyleSheet, View } from "react-native";

import { Icon } from "./icon";
import { Text } from "./text";
import { Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const C = useColors();
  let mostrarPista = false;
  if (hint && !error) {
    mostrarPista = true;
  }
  return (
    <View style={styles.fieldBox}>
      <Text style={[styles.label, { color: C.ink }]}>{label}</Text>
      {children}
      {mostrarPista ? <Text style={[Type.meta, { color: C.ink2 }]}>{hint}</Text> : null}
      {error ? (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Icon name="alert" size={18} color={C.danger} />
          <Text style={[Type.meta, styles.errorText, { color: C.danger }]}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldBox: {
    gap: 6,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: Weight.semibold,
  },
  error: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  errorText: {
    flex: 1,
    fontWeight: Weight.semibold,
  },
});
