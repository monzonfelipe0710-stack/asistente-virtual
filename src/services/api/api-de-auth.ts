import type { Transporte } from "@/services/transporte";
import type { UsuarioApi } from "@/types/api";

export class ApiDeAuth {
  constructor(private readonly transporte: Transporte) {}

  iniciarSesion(email: string, password: string) {
    return this.transporte.pedir<{ token: string; usuario: UsuarioApi }>("/auth/login", {
      metodo: "POST",
      cuerpo: { email, password },
    });
  }

  solicitarRecuperacion(email: string) {
    return this.transporte.pedir<{ mensaje: string }>("/auth/recuperar", {
      metodo: "POST",
      cuerpo: { email },
    });
  }

  restablecerPassword(token: string, password: string) {
    return this.transporte.pedir<{ mensaje: string }>("/auth/restablecer", {
      metodo: "POST",
      cuerpo: { token, password },
    });
  }

  cambiarPassword(passwordActual: string, passwordNueva: string) {
    return this.transporte.pedir<{ mensaje: string; token: string; usuario: UsuarioApi }>(
      "/auth/cambiar-password",
      {
        metodo: "POST",
        cuerpo: { passwordActual, passwordNueva },
      }
    );
  }
}
