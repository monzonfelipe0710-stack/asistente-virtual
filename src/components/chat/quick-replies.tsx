import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type } from "@/constants/theme";
import { quickReplies } from "@/constants/sugerencias";
import { useColors } from "@/hooks/use-colors";
import { vibrarAlElegir } from "@/services/haptica";

function QuickRepliesBase({ onSelect }: { onSelect: (consulta: string) => void }) {
  const C = useColors();

  return (
    <View style={styles.lista}>
      {quickReplies.map((sugerencia, indice) => (
        <View
          key={sugerencia.label}
          style={{
            borderBottomColor: C.border,
            borderBottomWidth: indice === quickReplies.length - 1 ? 0 : 1,
          }}
        >
          <Pressable
            onPress={() => {
              vibrarAlElegir();
              onSelect(sugerencia.query);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${sugerencia.label}. ${sugerencia.description}`}
            style={({ pressed }) => [styles.fila, pressed && { backgroundColor: C.surface }]}
          >
            <View style={[styles.icono, { backgroundColor: C.surface2 }]}>
              <Icon name={sugerencia.icon} size={22} color={C.ink} />
            </View>
            <View style={styles.texto}>
              <Text style={[Type.rowTitle, { color: C.ink }]}>{sugerencia.label}</Text>
              <Text style={[Type.meta, { color: C.ink2 }]}>{sugerencia.description}</Text>
            </View>
            <Icon name="chevronRight" size={20} color={C.ink2} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

export const QuickReplies = memo(QuickRepliesBase);

const styles = StyleSheet.create({
  lista: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: Spacing[5],
    paddingBottom: 6,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    minHeight: 64,
    paddingVertical: Spacing[3] + 2,
    marginHorizontal: -Spacing[2],
    paddingHorizontal: Spacing[2],
    borderRadius: Radius.lg,
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radius.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  texto: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
