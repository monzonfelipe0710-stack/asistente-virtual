import { useIsFocused } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatBotAvatar } from "@/components/avatar/chat-bot-avatar";
import { ChatInput } from "./chat-input";
import { MessageBubble } from "./message-bubble";
import { QuickReplies } from "./quick-replies";
import { SugerenciaDeIngreso } from "./sugerencia-de-ingreso";
import { TypingIndicator } from "./typing-indicator";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icon";
import { Plegable } from "@/components/ui/plegable";
import { Text } from "@/components/ui/text";
import { Motion, Radius, Size, Spacing, Type } from "@/constants/theme";
import { useChatActivo } from "@/hooks/use-contexto-de-chat";
import { useColors } from "@/hooks/use-colors";
import type { ChatMessage } from "@/types/chat";
import { useChat } from "@/hooks/use-chat";
import { useKeyboardHeight } from "@/hooks/use-keyboard-height";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";

const keyExtractor = (mensaje: ChatMessage) => String(mensaje.id);

function calcularIdMaximo(mensajes: ChatMessage[] | undefined): number {
  let mayor = 0;
  if (mensajes === undefined) {
    return mayor;
  }
  for (const mensaje of mensajes) {
    if (mensaje.id > mayor) {
      mayor = mensaje.id;
    }
  }
  return mayor;
}

function hayMensajes(mensajes: ChatMessage[] | undefined): boolean {
  if (mensajes === undefined) {
    return false;
  }
  return mensajes.length > 0;
}

function ErrorDeEnvio({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  const C = useColors();
  return (
    <View style={styles.errorFila}>
      <View
        style={[styles.error, { backgroundColor: C.badBg, borderColor: C.bad }]}
        accessibilityRole="alert"
      >
        <View style={styles.errorCabecera}>
          <Icon name="wifiOff" size={28} color={C.bad} />
          <View style={styles.errorTexto}>
            <Text style={[Type.bodyStrong, { color: C.ink }]}>No se pudo enviar</Text>
            <Text style={[Type.meta, { color: C.ink }]}>{mensaje}</Text>
          </View>
        </View>
        <Btn label="Reintentar" icon="sync" size="md" onPress={onReintentar} />
      </View>
    </View>
  );
}

function AvisoDeInterrupcion({ onReintentar }: { onReintentar: () => void }) {
  const C = useColors();
  return (
    <View style={styles.interrumpidoFila} accessibilityRole="alert">
      <Text style={[Type.meta, { color: C.ink2 }]}>Respuesta interrumpida.</Text>
      <Btn label="Reintentar" icon="sync" variant="ghost" size="md" onPress={onReintentar} />
    </View>
  );
}

function PieDeLaLista({
  escribiendo,
  fallo,
  interrumpido,
  onReintentar,
}: {
  escribiendo: boolean;
  fallo: string | null;
  interrumpido: boolean;
  onReintentar: () => void;
}) {
  if (escribiendo) {
    return <TypingIndicator />;
  }
  if (fallo) {
    return <ErrorDeEnvio mensaje={fallo} onReintentar={onReintentar} />;
  }
  if (interrumpido) {
    return <AvisoDeInterrupcion onReintentar={onReintentar} />;
  }
  return null;
}

function ChatWindowBase() {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const alturaDelTeclado = useKeyboardHeight();
  const reducirAnimaciones = useReducirAnimaciones();
  const enfocada = useIsFocused();
  const { activa, obtener, guardar } = useChatActivo();
  const [inicial] = useState(() => {
    const conversacion = obtener(activa);
    if (conversacion === undefined) {
      return undefined;
    }
    return conversacion.mensajes;
  });
  const alCambiar = useCallback(
    (mensajes: ChatMessage[]) => {
      guardar(activa, mensajes);
    },
    [activa, guardar]
  );
  const { messages, isTyping, send, fallo, interrumpido, reintentar, regenerar, calificar, detener } = useChat(
    inicial,
    alCambiar
  );
  const acciones = useMemo(
    () => ({ ocupado: isTyping, onRegenerar: regenerar, onCalificar: calificar }),
    [isTyping, regenerar, calificar]
  );
  const [escribiendo, setEscribiendo] = useState(false);
  const [altoDeLaBarra, setAltoDeLaBarra] = useState(Size.composer + 8);
  const [altoDeLaLista, setAltoDeLaLista] = useState(0);
  const [altoDelPie, setAltoDelPie] = useState(0);
  const alturasMedidas = useRef<Record<number, number>>({});
  const idFijadoActual = useRef<number | null>(null);
  const [alturas, setAlturas] = useState<Record<number, number>>({});
  const [idFijado, setIdFijado] = useState<number | null>(null);
  const listRef = useRef<FlatList>(null);
  const ultimosMensajes = useRef(messages);
  const idMaximoInicial = useRef(calcularIdMaximo(inicial));
  const restaurando = useRef(hayMensajes(inicial));
  const temporizadorDelScroll = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hayFallo = fallo !== null && fallo !== "";
  const empezo = messages.length > 0 || isTyping || hayFallo;
  const ultimoMensaje: ChatMessage | undefined = messages[messages.length - 1];
  let ultimoId: number | undefined = undefined;
  let ultimoTipo: ChatMessage["type"] | undefined = undefined;
  if (ultimoMensaje !== undefined) {
    ultimoId = ultimoMensaje.id;
    ultimoTipo = ultimoMensaje.type;
  }
  const arriba = insets.top + Size.header;
  // En iOS el teclado tapa la pantalla (no la achica): la barra sube con él y la lista tiene que
  // sumar su alto abajo, o el final de la conversación queda detrás y la lista rebota al bajar.
  let tecladoQueTapa = 0;
  if (Platform.OS === "ios") {
    tecladoQueTapa = alturaDelTeclado;
  }
  let espacioInferior = Math.max(insets.bottom, Spacing[3]);
  if (alturaDelTeclado > 0) {
    espacioInferior = tecladoQueTapa + Spacing[3];
  }
  const paddingInferior = espacioInferior + altoDeLaBarra + Spacing[5];

  let indiceFijado = -1;
  if (idFijado !== null) {
    indiceFijado = messages.findIndex((mensaje) => mensaje.id === idFijado);
  }
  let restante = altoDelPie;
  for (let indice = Math.max(indiceFijado, 0); indice < messages.length; indice++) {
    const alto = alturas[messages[indice].id];
    if (alto !== undefined) {
      restante += alto;
    }
  }
  let relleno = 0;
  if (indiceFijado >= 0) {
    relleno = Math.max(0, altoDeLaLista - arriba - restante - paddingInferior);
  }

  // Con Reanimated: sigue al teclado en el hilo de la interfaz, sin pasar por el JavaScript del chat.
  const espacioAnimado = useSharedValue(espacioInferior);
  useEffect(() => {
    espacioAnimado.set(
      withTiming(espacioInferior, {
        duration: reducirAnimaciones ? 0 : Motion.sheet,
        easing: Easing.bezier(...Motion.bezier),
      })
    );
  }, [espacioInferior, reducirAnimaciones, espacioAnimado]);
  const estiloDeLaBarra = useAnimatedStyle(() => ({ bottom: espacioAnimado.get() }));
  const estiloDeLaBienvenida = useAnimatedStyle(() => ({
    paddingBottom: espacioAnimado.get() + altoDeLaBarra,
  }));

  useEffect(() => {
    const alSubir = Keyboard.addListener("keyboardDidShow", () => setEscribiendo(true));
    const alBajar = Keyboard.addListener("keyboardDidHide", () => setEscribiendo(false));
    return () => {
      alSubir.remove();
      alBajar.remove();
    };
  }, []);

  useEffect(() => {
    ultimosMensajes.current = messages;
  }, [messages]);

  useEffect(() => {
    if (ultimoTipo !== "user" || ultimoId === undefined) return;
    if (ultimoId <= idMaximoInicial.current) return;
    idFijadoActual.current = ultimoId;
    setAlturas(alturasMedidas.current);
    setIdFijado(ultimoId);
  }, [ultimoId, ultimoTipo]);

  useEffect(() => {
    if (idFijado === null) return;
    const id = setTimeout(() => {
      const indice = ultimosMensajes.current.findIndex((m) => m.id === idFijado);
      if (indice >= 0) {
        listRef.current?.scrollToIndex({ index: indice, viewOffset: arriba, animated: true });
      }
    }, 60);
    return () => clearTimeout(id);
  }, [idFijado, arriba]);

  useEffect(() => {
    if (!restaurando.current) return;
    const id = setTimeout(() => {
      restaurando.current = false;
    }, 800);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    return () => {
      if (temporizadorDelScroll.current !== null) {
        clearTimeout(temporizadorDelScroll.current);
      }
    };
  }, []);

  const alMedir = useCallback((id: number, alto: number) => {
    if (alturasMedidas.current[id] === alto) return;
    alturasMedidas.current = { ...alturasMedidas.current, [id]: alto };
    if (idFijadoActual.current !== null) {
      setAlturas(alturasMedidas.current);
    }
  }, []);

  const alFallarElScroll = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      if (temporizadorDelScroll.current !== null) {
        clearTimeout(temporizadorDelScroll.current);
      }
      temporizadorDelScroll.current = setTimeout(() => {
        temporizadorDelScroll.current = null;
        listRef.current?.scrollToIndex({ index, viewOffset: arriba, animated: true });
      }, 80);
    },
    [arriba]
  );

  const dibujarMensaje = useCallback(
    ({ item }: ListRenderItemInfo<ChatMessage>) => {
      const esElUltimo = item.id === ultimoId;
      const esNuevo = item.id > idMaximoInicial.current;
      let accionesDelMensaje: typeof acciones | undefined = undefined;
      if (esElUltimo && item.type === "bot") {
        accionesDelMensaje = acciones;
      }
      return (
        <View onLayout={(evento) => alMedir(item.id, evento.nativeEvent.layout.height)}>
          <MessageBubble message={item} escribiendo={esElUltimo && esNuevo} acciones={accionesDelMensaje} />
        </View>
      );
    },
    [ultimoId, alMedir, acciones]
  );

  return (
    <View style={styles.chat}>
      {empezo ? (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={keyExtractor}
          renderItem={dibujarMensaje}
          style={styles.lista}
          contentContainerStyle={[
            { paddingTop: arriba, paddingBottom: paddingInferior },
          ]}
          onLayout={(e) => setAltoDeLaLista(e.nativeEvent.layout.height)}
          onScrollToIndexFailed={alFallarElScroll}
          onScrollBeginDrag={() => {
            restaurando.current = false;
          }}
          onContentSizeChange={() => {
            if (restaurando.current) listRef.current?.scrollToEnd({ animated: false });
          }}
          ListFooterComponent={
            <View>
              <View onLayout={(e) => setAltoDelPie(e.nativeEvent.layout.height)}>
                <PieDeLaLista
                  escribiendo={isTyping}
                  fallo={fallo}
                  interrumpido={interrumpido}
                  onReintentar={reintentar}
                />
              </View>
              <View style={{ height: relleno }} />
            </View>
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      ) : (
        <Animated.View
          style={[
            styles.lista,
            { paddingTop: arriba },
            estiloDeLaBienvenida,
          ]}
        >
          {/* Si la bienvenida no entra (pantalla chica o letra grande del sistema), se desplaza en
              lugar de desbordarse sobre el encabezado y las sugerencias. Si entra, no cambia nada. */}
          <ScrollView
            style={styles.lista}
            contentContainerStyle={styles.crecer}
            alwaysBounceVertical={false}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Pressable style={styles.crecer} onPress={Keyboard.dismiss} accessible={false}>
              <View style={styles.bienvenida}>
                <ChatBotAvatar size={56} pausado={!enfocada} />
                <Text style={[Type.pageTitle, styles.pregunta, { color: C.ink }]}>¿En qué te ayudo hoy?</Text>
                <Plegable abierto={!escribiendo}>
                  <Text style={[Type.lead, styles.bajada, { color: C.ink2 }]}>
                    Consultá por trámites de Recursos Humanos.
                  </Text>
                </Plegable>
              </View>
              <Plegable abierto={!escribiendo}>
                <SugerenciaDeIngreso />
                <QuickReplies onSelect={send} />
              </Plegable>
            </Pressable>
          </ScrollView>
        </Animated.View>
      )}

      <Animated.View style={[styles.abajo, estiloDeLaBarra]}>
        <View onLayout={(e) => setAltoDeLaBarra(e.nativeEvent.layout.height)}>
          <ChatInput
            onSend={send}
            onStop={detener}
            onFocusChange={setEscribiendo}
            disabled={isTyping}
          />

          <View style={styles.bajarAviso}>
            <Plegable abierto={!escribiendo && !empezo}>
              <Text style={[styles.aviso, { color: C.ink2 }]}>
                ChatAP puede equivocarse. Confirmá en Mesa de Entradas.
              </Text>
            </Plegable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

export const ChatWindow = memo(ChatWindowBase);

const styles = StyleSheet.create({
  chat: {
    flex: 1,
  },
  lista: {
    flex: 1,
  },
  abajo: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  crecer: {
    flexGrow: 1,
  },
  bienvenida: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing[4],
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[6],
  },
  pregunta: {
    textAlign: "center",
  },
  bajada: {
    textAlign: "center",
    maxWidth: 300,
  },
  aviso: {
    marginTop: Spacing[2],
    paddingHorizontal: Spacing[5],
    fontSize: 14,
    lineHeight: 19,
    textAlign: "center",
  },
  bajarAviso: {
    transform: [{ translateY: 6 }],
  },
  interrumpidoFila: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing[2],
    marginTop: Spacing[4],
    paddingHorizontal: Spacing[5],
  },
  errorFila: {
    marginTop: Spacing[6],
    paddingHorizontal: Spacing[5],
  },
  error: {
    gap: Spacing[3],
    padding: Spacing[4],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  errorCabecera: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing[3],
  },
  errorTexto: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
