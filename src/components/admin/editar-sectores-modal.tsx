import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeSectores } from "@/services/composicion";
import type { SectorApi } from "@/types/api";
import type { AuthUser } from "@/types/auth";
import { Btn } from "@/components/ui/btn";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { Radius, Spacing, Type } from "@/constants/theme";
import { SelectorDeSectores } from "./selector-de-sectores";

// "Tránsito", "Tránsito y Policía"; con más de dos, solo la cantidad para que el aviso sea corto.
function nombrarSectores(nombres: string[]) {
  if (nombres.length === 1) return nombres[0];
  if (nombres.length === 2) return `${nombres[0]} y ${nombres[1]}`;
  return `${nombres.length} sectores`;
}

// Explica, antes de guardar, qué cambia para el Empleado con los sectores elegidos.
function avisoDelCambio(nombre: string, actuales: SectorApi[], elegidos: number[]) {
  const quitados = actuales.filter((s) => !elegidos.includes(s.id)).map((s) => s.nombre);
  if (elegidos.length === 0) {
    return `Si guardás así, ${nombre} se queda sin sectores y no va a poder crear ni editar trámites hasta que le asignes uno.`;
  }
  if (quitados.length > 0) {
    return `${nombre} va a dejar de poder editar los trámites de ${nombrarSectores(quitados)}. Los trámites no se borran: siguen en el sistema y en el chat.`;
  }
  return null;
}

// Administración cambia los sectores de un Empleado. El server reemplaza la lista completa.
export function EditarSectoresModal({
  empleado,
  actuales,
  onClose,
  onGuardados,
}: {
  empleado: AuthUser;
  actuales: SectorApi[];
  onClose: () => void;
  onGuardados: (sectores: SectorApi[], mensaje: string) => void;
}) {
  const C = useColors();
  const push = useToast();
  const [sectores, setSectores] = useState<SectorApi[] | null>(null);
  const [elegidos, setElegidos] = useState<number[]>(actuales.map((s) => s.id));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    apiDeSectores.pedirSectores()
      .then((lista) => {
        if (activo) setSectores(lista);
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se pudieron cargar los sectores."));
      });
    return () => {
      activo = false;
    };
  }, []);

  let aviso: string | null = null;
  if (sectores) {
    aviso = avisoDelCambio(empleado.name, actuales, elegidos);
  }
  const mostrarCargando = !sectores && !error;

  async function guardar() {
    setError("");
    setGuardando(true);
    try {
      const { mensaje, sectores: nuevos } = await apiDeSectores.asignarSectoresAUsuario(empleado.id, elegidos);
      onGuardados(nuevos, mensaje);
    } catch (e) {
      const mensaje = mensajeDeError(e, "No se pudieron guardar los sectores.");
      setError(mensaje);
      push(mensaje);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      open
      title="Editar sectores"
      onClose={onClose}
      footer={[
        <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={onClose} />,
        <Btn key="guardar" label="Guardar" onPress={guardar} loading={guardando} disabled={!sectores} />,
      ]}
    >
      <Text style={[Type.meta, { color: C.ink2 }]}>
        {`${empleado.name} solo puede crear y editar trámites de los sectores que elijas.`}
      </Text>
      {mostrarCargando && <ActivityIndicator color={C.accent} />}
      {!!sectores && <SelectorDeSectores sectores={sectores} elegidos={elegidos} onCambiar={setElegidos} />}
      {!!aviso && (
        <View style={[styles.aviso, { backgroundColor: C.warnBg }]} accessibilityLiveRegion="polite">
          <Text style={[Type.meta, { color: C.warn }]}>{aviso}</Text>
        </View>
      )}
      {!!error && (
        <Text style={[Type.meta, { color: C.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  aviso: {
    padding: Spacing[3],
    borderRadius: Radius.lg,
  },
});
