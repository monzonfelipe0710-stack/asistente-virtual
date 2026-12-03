import { Pressable, StyleSheet, View } from "react-native";

import { Btn } from "@/componentes/ui/Btn";
import { Modal } from "@/componentes/ui/Modal";
import { Text } from "@/componentes/ui/Text";
import { Toggle } from "@/componentes/ui/Toggle";
import {
  Radius,
  setColorScheme,
  Spacing,
  Type,
  useColors,
  useColorScheme,
  Weight,
} from "@/tema/theme";
import {
  AJUSTES_POR_DEFECTO,
  cambiarAjustes,
  ESCALAS,
  useAjustes,
  type Ajustes,
  type TamanoDeTexto,
} from "@/estado/accesibilidad";
import { vibrarAlConfirmar, vibrarAlElegir } from "@/servicios/haptica";

const TAMANOS = Object.keys(ESCALAS) as TamanoDeTexto[];
const TAMANO_DE_LA_A = [15, 18, 21, 25];

const INTERRUPTORES: {
  clave: "altoContraste" | "letraLegible" | "reducirAnimaciones" | "vibracion";
  titulo: string;
  pista: string;
}[] = [
  { clave: "altoContraste", titulo: "Alto contraste", pista: "Colores más fuertes y bordes marcados." },
  { clave: "letraLegible", titulo: "Letra más legible", pista: "Tipografía clara y más espaciada." },
  { clave: "reducirAnimaciones", titulo: "Reducir animaciones", pista: "Sin movimiento ni escritura letra a letra." },
  { clave: "vibracion", titulo: "Vibración", pista: "Una vibración corta al mantener apretado y al confirmar." },
];

function sonLosAjustesPorDefecto(ajustes: Ajustes) {
  const claves = Object.keys(AJUSTES_POR_DEFECTO) as (keyof Ajustes)[];
  for (const clave of claves) {
    if (ajustes[clave] !== AJUSTES_POR_DEFECTO[clave]) {
      return false;
    }
  }
  return true;
}

function Interruptor({
  titulo,
  pista,
  valor,
  onPress,
}: {
  titulo: string;
  pista: string;
  valor: boolean;
  onPress: () => void;
}) {
  const C = useColors();
  return (
    <Pressable
      onPress={() => {
        onPress();
        vibrarAlElegir();
      }}
      accessibilityRole="switch"
      accessibilityLabel={titulo}
      accessibilityHint={pista}
      accessibilityState={{ checked: valor }}
      style={[styles.interruptor, { backgroundColor: C.surface, borderColor: C.border }]}
    >
      <View style={styles.interruptorTexto}>
        <Text style={[Type.rowTitle, { color: C.ink }]}>{titulo}</Text>
        <Text style={[Type.meta, { color: C.ink2 }]}>{pista}</Text>
      </View>
      <Toggle value={valor} />
    </Pressable>
  );
}

function SelectorDeTamano() {
  const C = useColors();
  const ajustes = useAjustes();

  return (
    <View style={styles.tamanos}>
      <Text style={[Type.overline, styles.tamanosTitulo, { color: C.ink2 }]}>TAMAÑO DEL TEXTO</Text>
      <View
        style={[styles.tamanosFila, { backgroundColor: C.surface, borderColor: C.border }]}
        accessibilityRole="radiogroup"
        accessibilityLabel="Tamaño del texto"
      >
        {TAMANOS.map((tamano, indice) => {
          const activo = tamano === ajustes.tamanoDeTexto;
          let colorDelFondo = "transparent";
          let colorDeLaLetra = C.ink2;
          let colorDelBorde = "transparent";
          if (activo) {
            colorDelFondo = C.activeBg;
            colorDeLaLetra = C.activeInk;
            if (ajustes.altoContraste) {
              colorDelBorde = C.activeInk;
            }
          }
          return (
            <Pressable
              key={tamano}
              onPress={() => {
                cambiarAjustes({ tamanoDeTexto: tamano });
                vibrarAlElegir();
              }}
              accessibilityRole="radio"
              accessibilityLabel={`Tamaño del texto: ${tamano}`}
              accessibilityState={{ checked: activo }}
              aria-checked={activo}
              style={[styles.tamano, { backgroundColor: colorDelFondo, borderColor: colorDelBorde }]}
            >
              <Text
                style={{
                  fontSize: TAMANO_DE_LA_A[indice],
                  lineHeight: TAMANO_DE_LA_A[indice] + 4,
                  fontWeight: Weight.bold,
                  color: colorDeLaLetra,
                }}
              >
                A
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[Type.meta, { color: C.ink2 }]} accessibilityLiveRegion="polite">
        {`Actual: ${ajustes.tamanoDeTexto}`}
      </Text>
    </View>
  );
}

export function VentanaAccesibilidad({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ajustes = useAjustes();
  const oscuro = useColorScheme() === "dark";
  const sinCambios = !oscuro && sonLosAjustesPorDefecto(ajustes);

  return (
    <Modal
      open={open}
      title="Accesibilidad"
      icono="access"
      onClose={onClose}
      footer={
        <Btn
          label="Restablecer"
          variant="secondary"
          size="md"
          disabled={sinCambios}
          onPress={() => {
            cambiarAjustes(AJUSTES_POR_DEFECTO);
            setColorScheme("light");
            vibrarAlConfirmar();
          }}
        />
      }
    >
      <Interruptor
        titulo="Modo oscuro"
        pista="Cambiar entre el tema claro y el oscuro."
        valor={oscuro}
        onPress={() => {
          if (oscuro) {
            setColorScheme("light");
          } else {
            setColorScheme("dark");
          }
        }}
      />

      <SelectorDeTamano />

      <View style={styles.interruptores}>
        {INTERRUPTORES.map(({ clave, titulo, pista }) => (
          <Interruptor
            key={clave}
            titulo={titulo}
            pista={pista}
            valor={ajustes[clave]}
            onPress={() => cambiarAjustes({ [clave]: !ajustes[clave] })}
          />
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tamanos: {
    gap: Spacing[2],
  },
  tamanosTitulo: {
    letterSpacing: 0.8,
  },
  tamanosFila: {
    flexDirection: "row",
    gap: Spacing[1],
    padding: Spacing[1],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  tamano: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.button,
    borderWidth: 2,
  },
  interruptores: {
    gap: Spacing[3],
  },
  interruptor: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    minHeight: 64,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  interruptorTexto: {
    flex: 1,
    minWidth: 0,
  },
});
