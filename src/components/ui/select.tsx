import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";

import { BottomSheet, ListaDeLaHoja } from "./bottom-sheet";
import { Icon } from "./icon";
import { SearchInput } from "./search-input";
import { Text } from "./text";
import { Radius, Size, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { vibrarAlElegir } from "@/services/haptica";

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function filtrarOpciones<T extends string>(options: readonly T[], busqueda: string) {
  const textoBuscado = normalizar(busqueda);
  if (textoBuscado === "") {
    return options;
  }
  const encontradas: T[] = [];
  for (const option of options) {
    if (normalizar(option).includes(textoBuscado)) {
      encontradas.push(option);
    }
  }
  return encontradas;
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  placeholder = "Seleccionar…",
  buscable = false,
  placeholderDeBusqueda = "Buscar…",
  textoSinResultados = "No hay opciones con ese nombre.",
}: {
  value: T | "";
  options: readonly T[];
  onChange: (value: T) => void;
  placeholder?: string;
  buscable?: boolean;
  placeholderDeBusqueda?: string;
  textoSinResultados?: string;
}) {
  const C = useColors();
  const [open, setOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const visibles = filtrarOpciones(options, busqueda);

  function cerrar() {
    setOpen(false);
    setBusqueda("");
  }

  function choose(option: T) {
    onChange(option);
    vibrarAlElegir();
    cerrar();
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value || placeholder}
        style={({ pressed }) => [
          styles.field,
          { backgroundColor: pressed ? C.surface : C.canvas, borderColor: C.borderStrong },
        ]}
      >
        <Text style={[styles.value, { color: value ? C.ink : C.ink3 }]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Icon name="chevronDown" size={22} color={C.ink} />
      </Pressable>

      <BottomSheet open={open} onClose={cerrar} contenidoHastaAbajo>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.contenido}
        >
          {buscable && (
            <View style={styles.busqueda}>
              <SearchInput
                value={busqueda}
                onChangeText={setBusqueda}
                placeholder={placeholderDeBusqueda}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel={placeholderDeBusqueda}
              />
            </View>
          )}
          <ListaDeLaHoja
            style={styles.list}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {visibles.length === 0 && (
              <Text style={[Type.meta, styles.sinResultados, { color: C.ink2 }]}>{textoSinResultados}</Text>
            )}
            {visibles.map((option, indice) => {
              const selected = option === value;
              return (
                <Pressable
                  key={`${indice}-${option}`}
                  onPress={() => choose(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      borderBottomColor: C.border,
                      borderBottomWidth: indice === visibles.length - 1 ? 0 : 1,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      { color: C.ink, fontWeight: selected ? Weight.bold : Weight.normal },
                    ]}
                  >
                    {option}
                  </Text>
                  {selected && <Icon name="check" size={22} color={C.accent} />}
                </Pressable>
              );
            })}
          </ListaDeLaHoja>
        </KeyboardAvoidingView>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing[2],
    minHeight: Size.input,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    paddingHorizontal: Spacing[4],
  },
  value: {
    fontSize: 17,
    flexShrink: 1,
  },
  contenido: {
    flexShrink: 1,
  },
  busqueda: {
    marginBottom: Spacing[3],
  },
  list: {
    maxHeight: 420,
  },
  sinResultados: {
    paddingVertical: Spacing[4],
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing[3],
    minHeight: Size.input,
    borderBottomWidth: 1,
  },
  optionText: {
    fontSize: 17,
    flexShrink: 1,
  },
});
