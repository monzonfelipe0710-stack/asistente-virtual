import { useCallback, useEffect, useState, type ReactNode } from "react";

import { ContextoDeAuth } from "@/hooks/use-contexto-de-auth";
import { observableDeSesion, servicioDeSesion } from "@/services/composicion";
import type { UsuarioApi } from "@/types/api";
import type { AuthUser, RegisterInput } from "@/types/auth";

async function register(input: RegisterInput): Promise<string> {
  return servicioDeSesion.registrar(input);
}

async function requestPasswordReset(email: string): Promise<void> {
  await servicioDeSesion.solicitarRecuperacion(email);
}

async function validateResetToken(token: string): Promise<{ ok: boolean }> {
  return servicioDeSesion.validarTokenDeRestablecimiento(token);
}

async function resetPassword(token: string, newPassword: string): Promise<boolean> {
  return servicioDeSesion.restablecer(token, newPassword);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    servicioDeSesion.olvidarSesion();
    setUser(null);
    await servicioDeSesion.borrarSesionGuardada();
  }, []);

  useEffect(() => {
    const observador = { actualizar: logout };
    observableDeSesion.agregarObservador(observador);
    return () => observableDeSesion.eliminarObservador(observador);
  }, [logout]);

  useEffect(() => {
    let activo = true;
    servicioDeSesion.leerSesionGuardada().then((sesion) => {
      if (!activo) return;
      if (sesion?.token && sesion.usuario) {
        const restaurado = servicioDeSesion.establecerSesion(sesion.token, sesion.usuario);
        setUser(restaurado);
        servicioDeSesion.calentarSesion();
      }
      setLoading(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  async function guardarSesion(token: string, usuario: UsuarioApi): Promise<AuthUser> {
    const autenticado = servicioDeSesion.establecerSesion(token, usuario);
    setUser(autenticado);
    await servicioDeSesion.persistirSesion(token, usuario);
    return autenticado;
  }

  async function login(email: string, password: string): Promise<AuthUser> {
    const { token, usuario } = await servicioDeSesion.iniciarSesion(email, password);
    return guardarSesion(token, usuario);
  }

  async function changePassword(currentPassword: string, newPassword: string): Promise<AuthUser> {
    const { token, usuario } = await servicioDeSesion.cambiarPassword(currentPassword, newPassword);
    return guardarSesion(token, usuario);
  }

  const userRole = user?.role ?? null;
  const isStaff = userRole === "Administración" || userRole === "Empleado";

  return (
    <ContextoDeAuth.Provider
      value={{
        user,
        userRole,
        loading,
        isStaff,
        login,
        register,
        logout,
        requestPasswordReset,
        validateResetToken,
        resetPassword,
        changePassword,
      }}
    >
      {children}
    </ContextoDeAuth.Provider>
  );
}
