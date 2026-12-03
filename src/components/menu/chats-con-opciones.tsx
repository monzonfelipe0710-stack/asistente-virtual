import { useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type ViewInstance,
} from "react-native";

import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { MenuEmergente, type Ancla } from "@/components/ui/menu-emergente";
import { Dialogo } from "@/components/ui/dialogo";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useEdicionDeConversaciones } from "@/hooks/use-conversaciones";
import type { Conversacion } from "@/types/chat";
import { useColors } from "@/hooks/use-colors";
import {
  vibrarAlAdvertir,
  vibrarAlConfirmar,
  vibrarAlElegir,
  vibrarAlMantener,
} from "@/services/haptica";

function FilaDeChat({
  conversacion,
  seleccionada,
  onAbrir,
  onOpciones,
}: {
  conversacion: Conversacion;
  seleccionada: boolean;
  onAbrir: () => void;
  onOpciones: (ancla: Ancla) => void;
}) {
  const C = useColors();
  const fila = useRef<ViewInstance>(null);
  const color = seleccionada ? C.activeInk : C.ink;

  function opciones() {
    vibrarAlMantener();
    fila.current?.measureInWindow((x, y, width, height) => onOpciones({ x, y, width, height }));
  }

  function alPedirAccionDeAccesibilidad(evento: AccessibilityActionEvent) {
    if (evento.nativeEvent.actionName === "longpress") {
      opciones();
    }
  }

  function obtenerColorDeFondo(pressed: boolean) {
    if (seleccionada) return C.activeBg;
    if (pressed) return C.surface2;
    return "transparent";
  }

  return (
    <Pressable
      ref={fila}
      onPress={onAbrir}
      onLongPress={opciones}
      accessibilityRole="menuitem"
      accessibilityLabel={conversacion.fijada ? `${conversacion.titulo}, fijado` : conversacion.titulo}
      accessibilityHint="Mantené apretado para fijar, cambiar el nombre o eliminar"
      accessibilityState={{ selected: seleccionada }}
      accessibilityActions={[{ name: "longpress", label: "Opciones del chat" }]}
      onAccessibilityAction={alPedirAccionDeAccesibilidad}
      style={({ pressed }) => [
        styles.fila,
        {
          backgroundColor: obtenerColorDeFondo(pressed),
          borderColor: seleccionada ? C.accent : "transparent",
        },
      ]}
    >
      <Text
        style={[
          styles.texto,
          { color, fontWeight: seleccionada ? Weight.bold : Weight.medium },
        ]}
        numberOfLines={1}
      >
        {conversacion.titulo}
      </Text>
      {conversacion.fijada && <Icon name="pin" size={18} color={color} />}
    </Pressable>
  );
}

// Lista de chats con sus opciones (mantener apretado): fijar, cambiar el nombre o eliminar.
// La usan el menú lateral y la pantalla de todos los chats.
export function ChatsConOpciones({
  conversaciones,
  idSeleccionado = null,
  onAbrir,
  textoVacio = "Todavía no hay chats.",
}: {
  conversaciones: Conversacion[];
  idSeleccionado?: string | null;
  onAbrir: (id: string) => void;
  textoVacio?: string;
}) {
  const C = useColors();
  const toast = useToast();
  const { eliminar, renombrar, alternarFijada } = useEdicionDeConversaciones();
  const [elegida, setElegida] = useState<{ id: string; ancla: Ancla } | null>(null);
  const [confirmando, setConfirmando] = useState<{ id: string; titulo: string } | null>(null);
  const [renombrando, setRenombrando] = useState<{ id: string; titulo: string } | null>(null);
  const conversacionElegida = conversaciones.find((c) => c.id === elegida?.id);
  const nombreVacio = renombrando === null || renombrando.titulo.trim() === "";

  function fijar() {
    vibrarAlElegir();
    if (elegida) alternarFijada(elegida.id);
    setElegida(null);
  }

  function pedirNombre() {
    vibrarAlElegir();
    if (conversacionElegida) {
      setRenombrando({ id: conversacionElegida.id, titulo: conversacionElegida.titulo });
    }
    setElegida(null);
  }

  function pedirConfirmacion() {
    vibrarAlAdvertir();
    if (conversacionElegida) {
      setConfirmando({ id: conversacionElegida.id, titulo: conversacionElegida.titulo });
    }
    setElegida(null);
  }

  function eliminarConfirmada() {
    if (confirmando) {
      eliminar(confirmando.id);
      vibrarAlConfirmar();
      toast("Chat eliminado");
    }
    setConfirmando(null);
  }

  function guardarNombre() {
    if (renombrando) {
      renombrar(renombrando.id, renombrando.titulo);
      vibrarAlConfirmar();
    }
    setRenombrando(null);
  }

  return (
    <View>
      {conversaciones.length === 0 ? (
        <Text style={[Type.meta, styles.vacio, { color: C.ink2 }]}>{textoVacio}</Text>
      ) : (
        <View style={styles.lista}>
          {conversaciones.map((conversacion) => (
            <FilaDeChat
              key={conversacion.id}
              conversacion={conversacion}
              seleccionada={conversacion.id === idSeleccionado}
              onAbrir={() => onAbrir(conversacion.id)}
              onOpciones={(ancla) => setElegida({ id: conversacion.id, ancla })}
            />
          ))}
        </View>
      )}

      <MenuEmergente
        compacto
        ancla={elegida?.ancla ?? null}
        opciones={[
          {
            texto: conversacionElegida?.fijada ? "Quitar fijado" : "Fijar",
            icono: "pin",
            onPress: fijar,
          },
          { texto: "Cambiar nombre", icono: "edit", onPress: pedirNombre },
          { texto: "Eliminar", icono: "trash", onPress: pedirConfirmacion, peligro: true },
        ]}
        onClose={() => setElegida(null)}
      />

      <Dialogo
        open={confirmando !== null}
        title="¿Querés eliminar este chat?"
        onClose={() => setConfirmando(null)}
        footer={[
          <Btn key="no" label="Cancelar" variant="secondary" onPress={() => setConfirmando(null)} />,
          <Btn key="si" label="Eliminar" variant="dangerFill" onPress={eliminarConfirmada} />,
        ]}
      >
        <Text style={[Type.body, { color: C.ink }]}>
          {`"${confirmando?.titulo ?? ""}" se va a borrar de tu historial y no se puede recuperar.`}
        </Text>
      </Dialogo>

      <Dialogo
        open={renombrando !== null}
        title="Cambiar nombre"
        onClose={() => setRenombrando(null)}
        footer={[
          <Btn key="no" label="Cancelar" variant="secondary" onPress={() => setRenombrando(null)} />,
          <Btn
            key="si"
            label="Guardar"
            onPress={guardarNombre}
            disabled={nombreVacio}
          />,
        ]}
      >
        <Field label="Nombre del chat">
          <Input
            value={renombrando?.titulo ?? ""}
            onChangeText={(titulo) => setRenombrando((actual) => (actual ? { ...actual, titulo } : actual))}
            maxLength={60}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={guardarNombre}
          />
        </Field>
      </Dialogo>
    </View>
  );
}

const styles = StyleSheet.create({
  vacio: {
    marginHorizontal: Spacing[2],
    paddingVertical: Spacing[2],
  },
  lista: {
    gap: 2,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
    minHeight: 52,
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  texto: {
    flex: 1,
    minWidth: 0,
    fontSize: 17,
    lineHeight: 21,
  },
});
