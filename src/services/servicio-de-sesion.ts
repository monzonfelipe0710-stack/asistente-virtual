import { usuarioDesdeApi } from "@/services/auth";
import type { RepositorioDeSesion } from "@/services/repositorio-de-sesion";
import type { SesionHttp } from "@/services/sesion-http";
import type { RegistroCiudadanoDatos, UsuarioApi } from "@/types/api";
import type { AuthUser, RegisterInput, SesionGuardada } from "@/types/auth";
import { validarRegistro } from "@/utils/validar-registro";
import { assertValidPassword, isValidEmail, normalizeEmail } from "@/utils/validaciones";

export interface ApiDeAutenticacion {
  iniciarSesion(email: string, password: string): Promise<SesionGuardada>;
  solicitarRecuperacion(email: string): Promise<unknown>;
  restablecerPassword(token: string, password: string): Promise<unknown>;
  cambiarPassword(passwordActual: string, passwordNueva: string): Promise<SesionGuardada>;
}

export interface ApiDeRegistroDeCiudadanos {
  registrarCiudadano(datos: RegistroCiudadanoDatos): Promise<{ mensaje: string }>;
}

export interface ApiDeConsultasPropias {
  pedirMisConsultas(): Promise<unknown>;
}

export class ServicioDeSesion {
  constructor(
    private readonly apiDeAuth: ApiDeAutenticacion,
    private readonly apiDeConsultas: ApiDeConsultasPropias,
    private readonly apiDeUsuarios: ApiDeRegistroDeCiudadanos,
    private readonly repositorioDeSesion: RepositorioDeSesion,
    private readonly sesionHttp: SesionHttp
  ) {}

  async iniciarSesion(email: string, password: string): Promise<SesionGuardada> {
    const correo = normalizeEmail(email);
    if (!isValidEmail(correo)) {
      throw new Error("Ingresá un correo electrónico válido.");
    }
    if (!password) {
      throw new Error("Ingresá tu contraseña.");
    }
    const { token, usuario } = await this.apiDeAuth.iniciarSesion(correo, password);
    return { token, usuario };
  }

  async cambiarPassword(actual: string, nueva: string): Promise<SesionGuardada> {
    if (!actual) {
      throw new Error("Ingresá tu contraseña actual.");
    }
    assertValidPassword(nueva);
    const { token, usuario } = await this.apiDeAuth.cambiarPassword(actual, nueva);
    return { token, usuario };
  }

  establecerSesion(token: string, usuario: UsuarioApi): AuthUser {
    const autenticado = usuarioDesdeApi(usuario);
    this.sesionHttp.fijarToken(token);
    return autenticado;
  }

  persistirSesion(token: string, usuario: UsuarioApi): Promise<boolean> {
    return this.repositorioDeSesion.guardar({ token, usuario });
  }

  olvidarSesion(): void {
    this.sesionHttp.fijarToken(null);
  }

  borrarSesionGuardada(): Promise<boolean> {
    return this.repositorioDeSesion.borrar();
  }

  leerSesionGuardada(): Promise<SesionGuardada | null> {
    return this.repositorioDeSesion.leer();
  }

  calentarSesion(): void {
    this.apiDeConsultas.pedirMisConsultas().catch(() => {});
  }

  async registrar(input: RegisterInput): Promise<string> {
    const datos = validarRegistro(input);
    const { mensaje } = await this.apiDeUsuarios.registrarCiudadano(datos);
    return mensaje;
  }

  async solicitarRecuperacion(email: string): Promise<void> {
    const correo = normalizeEmail(email);
    if (!isValidEmail(correo)) {
      throw new Error("Ingresá un correo electrónico válido.");
    }
    await this.apiDeAuth.solicitarRecuperacion(correo);
  }

  async validarTokenDeRestablecimiento(token: string): Promise<{ ok: boolean }> {
    return { ok: token.trim().length > 0 };
  }

  async restablecer(token: string, nuevaPassword: string): Promise<boolean> {
    assertValidPassword(nuevaPassword);
    await this.apiDeAuth.restablecerPassword(token.trim(), nuevaPassword);
    return true;
  }
}
