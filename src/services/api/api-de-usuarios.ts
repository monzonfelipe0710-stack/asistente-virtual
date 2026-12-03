import type { Transporte } from "@/services/transporte";
import type { EmpleadoDatos, RegistroCiudadanoDatos, UsuarioApi } from "@/types/api";

export class ApiDeUsuarios {
  constructor(private readonly transporte: Transporte) {}

  registrarCiudadano(datos: RegistroCiudadanoDatos) {
    return this.transporte.pedir<{ mensaje: string; usuario: UsuarioApi }>("/usuarios/registro-ciudadano", {
      metodo: "POST",
      cuerpo: datos,
    });
  }

  pedirUsuarios() {
    return this.transporte.pedir<UsuarioApi[]>("/usuarios");
  }

  cambiarEstadoDeUsuario(id: string, accion: "suspender" | "reactivar") {
    return this.transporte.pedir<{ mensaje: string }>(`/usuarios/${id}/${accion}`, { metodo: "PATCH" });
  }

  crearEmpleado(datos: EmpleadoDatos) {
    return this.transporte.pedir<{ mensaje: string; usuario: UsuarioApi }>("/usuarios", {
      metodo: "POST",
      cuerpo: datos,
    });
  }
}
