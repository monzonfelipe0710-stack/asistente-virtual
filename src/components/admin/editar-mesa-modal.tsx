import { useState } from "react";

import { useColors } from "@/hooks/use-colors";
import { ErrorDelServidor } from "@/services/error-del-servidor";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeMesas } from "@/services/composicion";
import type { DatosDeContactoDeMesa, MesaApi } from "@/types/api";
import { isValidEmail } from "@/utils/validaciones";
import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { Type } from "@/constants/theme";

// Mismas reglas que el server (validators/mesa.validator.js), para avisar antes de enviar.
const CARACTERES_DE_TELEFONO = /^[\p{L}\d\s+()\-/.:,]+$/u;

function errorDeHorario(valor: string) {
  if (valor.length > 150) return "El horario no puede superar los 150 caracteres.";
  if (!/\d/.test(valor)) return "El horario tiene que incluir al menos una hora (por ejemplo, “Lunes a viernes de 7 a 13”).";
  return null;
}

function contarDigitos(valor: string) {
  let cantidad = 0;
  for (const caracter of valor) {
    if (caracter >= "0" && caracter <= "9") {
      cantidad = cantidad + 1;
    }
  }
  return cantidad;
}

function errorDeTelefono(valor: string) {
  if (valor.length > 80) return "El teléfono no puede superar los 80 caracteres.";
  if (!CARACTERES_DE_TELEFONO.test(valor)) return "El teléfono solo puede tener números, letras, espacios y los signos + ( ) - / . : ,";
  if (contarDigitos(valor) < 6) return "El teléfono tiene que tener al menos 6 dígitos.";
  return null;
}

function errorDeEmail(valor: string) {
  if (valor.length > 120) return "El correo no puede superar los 120 caracteres.";
  if (!isValidEmail(valor)) return "El correo no es válido.";
  return null;
}

const CAMPOS = [
  { clave: "horario", nombre: "El horario", validar: errorDeHorario },
  { clave: "telefono", nombre: "El teléfono", validar: errorDeTelefono },
  { clave: "email", nombre: "El correo", validar: errorDeEmail },
] as const;

// Arma el pedido con los campos que cambiaron. El server no deja vaciar uno que ya tenía valor.
function armarCambios(mesa: MesaApi, valores: Record<keyof DatosDeContactoDeMesa, string>) {
  const cambios: DatosDeContactoDeMesa = {};
  for (const campo of CAMPOS) {
    const nuevo = valores[campo.clave].trim();
    const anterior = (mesa[campo.clave] ?? "").trim();
    if (nuevo === anterior) continue;
    if (!nuevo) return { error: `${campo.nombre} no puede quedar vacío.` };
    const error = campo.validar(nuevo);
    if (error) return { error };
    cambios[campo.clave] = nuevo;
  }
  return { cambios };
}

// El Empleado solo corrige horario, teléfono y correo de las mesas de su sector.
export function EditarMesaModal({
  mesa,
  onClose,
  onGuardada,
}: {
  mesa: MesaApi;
  onClose: () => void;
  onGuardada: (mesa: MesaApi) => void;
}) {
  const C = useColors();
  const [horario, setHorario] = useState(mesa.horario ?? "");
  const [telefono, setTelefono] = useState(mesa.telefono ?? "");
  const [email, setEmail] = useState(mesa.email ?? "");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const resultado = armarCambios(mesa, { horario, telefono, email });
    if (resultado.error) {
      setError(resultado.error);
      return;
    }
    const cambios = resultado.cambios ?? {};
    if (Object.keys(cambios).length === 0) {
      onClose();
      return;
    }
    setError("");
    setGuardando(true);
    try {
      const { mesa: actualizada } = await apiDeMesas.editarMesa(mesa.id, cambios);
      onGuardada(actualizada);
    } catch (e) {
      // 404: la mesa es de otro sector, general o la comparten trámites de otros sectores.
      if (e instanceof ErrorDelServidor && e.status === 404) {
        setError("Esta mesa la usan trámites de otros sectores. Pedile el cambio a Administración.");
      } else {
        setError(mensajeDeError(e, "No se pudo guardar la mesa."));
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      open
      title={mesa.nombre}
      onClose={onClose}
      footer={[
        <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={onClose} />,
        <Btn key="guardar" label="Guardar" onPress={guardar} loading={guardando} />,
      ]}
    >
      <Text style={[Type.meta, { color: C.ink2 }]}>
        Los cambios se ven enseguida en el chat, en todos los trámites que usan esta mesa.
      </Text>
      <Field label="Horario">
        <Input value={horario} onChangeText={setHorario} placeholder="Lunes a viernes de 7 a 13" maxLength={150} />
      </Field>
      <Field label="Teléfono">
        <Input
          value={telefono}
          onChangeText={setTelefono}
          placeholder="(0370) 442-6000"
          maxLength={80}
        />
      </Field>
      <Field label="Correo">
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="mesa@formosa.gob.ar"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={120}
        />
      </Field>
      {!!error && (
        <Text style={[Type.meta, { color: C.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </Modal>
  );
}
