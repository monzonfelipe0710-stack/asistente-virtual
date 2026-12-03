import { Children, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "./text";

import { BottomSheet, useAlDesplazarEnLaHoja, useArrastreDeLaHoja } from "./bottom-sheet";
import { Icon, type IconName } from "./icon";
import { ScrollConTeclado } from "./screen";
import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  lineasDelTitulo,
  icono,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  // Para títulos que pueden ser muy largos: los corta con "…" después de estas líneas.
  lineasDelTitulo?: number;
  icono?: IconName;
}) {
  return (
    <BottomSheet open={open} onClose={onClose}>
      <Contenido
        title={title}
        onClose={onClose}
        footer={footer}
        lineasDelTitulo={lineasDelTitulo}
        icono={icono}
      >
        {children}
      </Contenido>
    </BottomSheet>
  );
}

function Contenido({
  title,
  onClose,
  children,
  footer,
  lineasDelTitulo,
  icono,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  lineasDelTitulo?: number;
  icono?: IconName;
}) {
  const C = useColors();
  const actions = Children.toArray(footer);
  const arrastre = useArrastreDeLaHoja();
  const alDesplazar = useAlDesplazarEnLaHoja();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.flexShrink}
    >
      <View style={styles.titulo} {...arrastre}>
        {icono !== undefined && (
          <View style={[styles.icono, { backgroundColor: C.activeBg }]}>
            <Icon name={icono} size={20} color={C.activeInk} />
          </View>
        )}
        <Text
          style={[Type.sheetTitle, styles.tituloTexto, { color: C.ink }]}
          accessibilityRole="header"
          numberOfLines={lineasDelTitulo}
        >
          {title}
        </Text>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          style={({ pressed }) => [styles.cerrar, pressed && { backgroundColor: C.surface2 }]}
        >
          <Icon name="close" size={24} color={C.ink} />
        </Pressable>
      </View>

      <ScrollConTeclado
        conEspacio={false}
        onScroll={alDesplazar}
        style={styles.flexShrink}
        contentContainerStyle={styles.body}
      >
        {children}
      </ScrollConTeclado>

      {actions.length > 0 && (
        <View style={styles.footer}>
          {actions.map((accion, indice) => (
            <View key={indice} style={styles.action}>
              {accion}
            </View>
          ))}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flexShrink: {
    flexShrink: 1,
  },
  titulo: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: -Spacing[3],
  },
  tituloTexto: {
    flex: 1,
  },
  icono: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing[3],
  },
  cerrar: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingTop: Spacing[4],
    gap: Spacing[4],
  },
  footer: {
    flexDirection: "row",
    gap: Spacing[3],
    marginTop: Spacing[4],
  },
  action: {
    flex: 1,
  },
});
