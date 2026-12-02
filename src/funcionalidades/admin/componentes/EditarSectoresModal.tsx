import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";

import {
  asignarSectoresAUsuario,
  mensajeDeError,
  pedirSectores,
  type SectorApi,
} from "@/compartido/lib/backend";
import type { AuthUser } from "@/compartido/sesion/auth";
import { Btn } from "@/compartido/ui/Btn";
import { Modal } from "@/compartido/ui/Modal";
import { Text } from "@/compartido/ui/Text";
import { Type, useColors } from "@/compartido/constantes/theme";
import { SelectorDeSectores } from "./SelectorDeSectores";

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
  const [sectores, setSectores] = useState<SectorApi[] | null>(null);
  const [elegidos, setElegidos] = useState<number[]>(actuales.map((s) => s.id));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    pedirSectores()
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

  async function guardar() {
    setError("");
    setGuardando(true);
    try {
      const { mensaje, sectores: nuevos } = await asignarSectoresAUsuario(empleado.id, elegidos);
      onGuardados(nuevos, mensaje);
    } catch (e) {
      setError(mensajeDeError(e, "No se pudieron guardar los sectores."));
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
        {`${empleado.name} solo puede crear y editar trámites de los sectores que elijas. Si le quitás un sector, deja de poder editar los trámites de ese sector.`}
      </Text>
      {!sectores && !error && <ActivityIndicator color={C.accent} />}
      {!!sectores && <SelectorDeSectores sectores={sectores} elegidos={elegidos} onCambiar={setElegidos} />}
      {!!error && (
        <Text style={[Type.meta, { color: C.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </Modal>
  );
}
