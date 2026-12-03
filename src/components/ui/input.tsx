import { useRef, useState } from "react";
import {
  StyleSheet,
  View,
  type ViewInstance,
  type TextInputProps,
} from "react-native";

import { useAvisarFoco } from "./screen";
import { TextInput } from "./text-input";
import { Radius, Size, Spacing } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export function Input({
  invalid = false,
  style,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: TextInputProps & { invalid?: boolean }) {
  const C = useColors();
  const caja = useRef<ViewInstance>(null);
  const avisarFoco = useAvisarFoco();
  const [focused, setFocused] = useState(false);

  let colorDelBorde = C.borderStrong;
  if (invalid) {
    colorDelBorde = C.danger;
  } else if (focused) {
    colorDelBorde = C.accent;
  }

  let colorDelAnillo = "transparent";
  if (focused && invalid) {
    colorDelAnillo = C.danger;
  } else if (focused) {
    colorDelAnillo = C.ring;
  }

  return (
    <View
      ref={caja}
      style={[
        styles.ring,
        { borderColor: colorDelAnillo },
      ]}
    >
      <TextInput
        placeholderTextColor={C.ink3}
        multiline={multiline}
        onFocus={(e) => {
          setFocused(true);
          avisarFoco(caja.current);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          avisarFoco(null);
          onBlur?.(e);
        }}
        style={[
          styles.field,
          multiline && styles.multiline,
          {
            backgroundColor: C.canvas,
            borderColor: colorDelBorde,
            borderWidth: invalid || focused ? 2 : 1.5,
            color: C.ink,
          },
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    margin: -4,
    borderWidth: 4,
    borderRadius: Radius.xl + 4,
  },
  field: {
    minHeight: Size.input,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing[4],
    fontSize: 17,
  },
  multiline: {
    minHeight: 112,
    paddingTop: Spacing[3],
    paddingBottom: Spacing[3],
    lineHeight: 24,
    textAlignVertical: "top",
  },
});
