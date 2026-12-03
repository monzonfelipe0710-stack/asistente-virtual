import { TextInput as RNTextInput, type TextInputInstance, type TextInputProps } from "react-native";

import { ESCALAS } from "@/constants/accesibilidad";
import { useLetraLegible, useTamanoDeTexto } from "@/hooks/use-ajustes";
import { withFont } from "./text";

export function TextInput({
  style,
  ref,
  ...rest
}: TextInputProps & { ref?: React.Ref<TextInputInstance> }) {
  const tamanoDeTexto = useTamanoDeTexto();
  const letraLegible = useLetraLegible();
  return (
    <RNTextInput
      ref={ref}
      {...rest}
      style={withFont(style, ESCALAS[tamanoDeTexto], letraLegible)}
    />
  );
}
