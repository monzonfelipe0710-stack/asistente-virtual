import type { GeneroApi, UsuarioApi } from "@/types/api";

export type AuthRole = "Administración" | "Empleado" | "Ciudadano";

export type AuthStatus = "Activo" | "Pendiente" | "Rechazado" | "Suspendido";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  status?: AuthStatus;
  createdAt: string;
  debeCambiarPassword: boolean;
}

export interface SesionGuardada {
  token: string;
  usuario: UsuarioApi;
}

export interface RegisterInput {
  dni: string;
  genero: GeneroApi | "";
  nombre: string;
  apellido: string;
  email: string;
  password: string;
}

export interface SesionActual {
  user: AuthUser | null;
  userRole: AuthRole | null;
  loading: boolean;
  isStaff: boolean;
}

export interface AccionesDeAcceso {
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<string>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthUser>;
}

export interface RecuperacionDeClave {
  requestPasswordReset: (email: string) => Promise<void>;
  validateResetToken: (token: string) => Promise<{ ok: boolean }>;
  resetPassword: (token: string, newPassword: string) => Promise<boolean>;
}

export interface AuthValue extends SesionActual, AccionesDeAcceso, RecuperacionDeClave {}
