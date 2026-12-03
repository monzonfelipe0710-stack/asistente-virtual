import { useEffect } from "react";

import { Btn } from "@/components/ui/btn";
import { Dialogo } from "@/components/ui/dialogo";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { vibrarAlAdvertir } from "@/services/haptica";

export function DialogoCerrarSesion({
  open,
  onClose,
  onConfirmar,
}: {
  open: boolean;
  onClose: () => void;
  onConfirmar: () => Promise<void> | void;
}) {
  const C = useColors();
  const toast = useToast();

  useEffect(() => {
    if (open) vibrarAlAdvertir();
  }, [open]);

  async function confirmar() {
    onClose();
    await onConfirmar();
    toast("Sesión cerrada");
  }

  return (
    <Dialogo
      open={open}
      title="¿Querés cerrar la sesión?"
      onClose={onClose}
      footer={[
        <Btn key="no" label="Cancelar" variant="secondary" onPress={onClose} />,
        <Btn key="si" label="Cerrar sesión" variant="dangerFill" onPress={confirmar} />,
      ]}
    >
      <Text style={[Type.body, { color: C.ink }]}>
        Vas a salir de tu cuenta. Tus chats quedan guardados y los vas a ver cuando vuelvas a entrar.
      </Text>
    </Dialogo>
  );
}
