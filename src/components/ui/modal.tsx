import { Children, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "./text";

import { BottomSheet, useAlDesplazarEnLaHoja, useArrastreDeLaHoja, useRellenoDeLaLista } from "./bottom-sheet";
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
  tituloChico,
  icono,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  tituloChico?: boolean;
  icono?: IconName;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} contenidoHastaAbajo={Children.toArray(footer).length === 0}>
      <Contenido
        title={title}
        onClose={onClose}
        footer={footer}
        tituloChico={tituloChico}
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
  tituloChico,
  icono,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  tituloChico?: boolean;
  icono?: IconName;
}) {
  const C = useColors();
  const actions = Children.toArray(footer);
  const arrastre = useArrastreDeLaHoja();
  const alDesplazar = useAlDesplazarEnLaHoja();
  const relleno = useRellenoDeLaLista();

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
          style={[tituloChico ? Type.cardTitle : Type.sheetTitle, styles.tituloTexto, { color: C.ink }]}
          accessibilityRole="header"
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
        contentContainerStyle={[styles.body, relleno > 0 ? { paddingBottom: relleno } : null]}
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
