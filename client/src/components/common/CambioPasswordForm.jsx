import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import PasswordField from "./PasswordField";

/** POST /api/auth/cambiar-password: actual + nueva (8 o más caracteres) con confirmación. */
export default function CambioPasswordForm({ onChanged, submitLabel = "Actualizar contraseña" }) {
  const { changePassword } = useAuth();
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [changing, setChanging] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setPwError("");
    if (pw.next.length < 8) {
      setPwError("La contraseña nueva debe tener al menos 8 caracteres.");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwError("La confirmación no coincide con la contraseña nueva.");
      return;
    }
    setChanging(true);
    try {
      const usuario = await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      await onChanged?.(usuario);
    } catch (err) {
      setPwError(err.message || "No se pudo cambiar la contraseña.");
    } finally {
      setChanging(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <PasswordField label="Contraseña actual" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
      <PasswordField label="Contraseña nueva" value={pw.next} minLength={8} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
      <PasswordField label="Confirmar contraseña nueva" value={pw.confirm} minLength={8} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
      {pwError && <p role="alert" className="text-xs text-bad m-0">{pwError}</p>}
      <button type="submit" disabled={changing} className="btn-primary w-full text-[13px]! disabled:opacity-60">
        {changing ? "Actualizando…" : submitLabel}
      </button>
    </form>
  );
}
