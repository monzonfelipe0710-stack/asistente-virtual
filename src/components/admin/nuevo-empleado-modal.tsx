import { useEffect, useState } from "react";

import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PasswordInput } from "@/components/ui/password-input";
import { assertValidPassword, isValidEmail, normalizeEmail } from "@/utils/validaciones";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeSectores } from "@/services/composicion";
import type { EmpleadoDatos, SectorApi } from "@/types/api";
import { SelectorDeSectores } from "./selector-de-sectores";

function validarDatosDeEmpleado(nombre: string, correo: string, password: string) {
  if (!nombre.trim()) throw new Error("Ingresá el nombre.");
  if (!isValidEmail(correo)) throw new Error("Ingresá un correo electrónico válido.");
  assertValidPassword(password);
}

export function NuevoEmpleadoModal({
  open,
  onClose,
  onCrear,
}: {
  open: boolean;
  onClose: () => void;
  onCrear: (datos: EmpleadoDatos) => Promise<void>;
}) {
  const [sectores, setSectores] = useState<SectorApi[]>([]);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [elegidos, setElegidos] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  function cerrar() {
    setNombre("");
    setEmail("");
    setPassword("");
    setElegidos([]);
    setError("");
    onClose();
  }

  async function guardar() {
    setError("");
    const correo = normalizeEmail(email);
    try {
      validarDatosDeEmpleado(nombre, correo, password);
    } catch (e) {
      setError(mensajeDeError(e, "Revisá los datos."));
      return;
    }
    setGuardando(true);
    try {
      await onCrear({ nombre: nombre.trim(), email: correo, password, sectorIds: elegidos });
      cerrar();
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo crear el empleado."));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Nuevo empleado"
      onClose={cerrar}
      footer={<Btn label="Crear empleado" onPress={guardar} loading={guardando} />}
    >
      <Field label="Nombre y apellido">
        <Input value={nombre} onChangeText={setNombre} placeholder="Ana Pérez" autoCapitalize="words" />
      </Field>
      <Field label="Correo electrónico">
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="nombre@formosa.gob.ar"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </Field>
      <Field label="Contraseña provisoria" hint="Al menos 8 caracteres. Tendrá que cambiarla al ingresar.">
        <PasswordInput
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
        />
      </Field>

      <Field label="Sectores" error={error || undefined}>
        <SelectorDeSectores sectores={sectores} elegidos={elegidos} onCambiar={setElegidos} />
      </Field>
    </Modal>
  );
}
