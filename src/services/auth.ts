import type { EstadoApi, UsuarioApi } from "@/types/api";
import type { AuthRole, AuthStatus, AuthUser } from "@/types/auth";

const ROL_DESDE_API: Record<UsuarioApi["rol"], AuthRole> = {
  SUPERUSUARIO: "Administración",
  ADMINISTRADOR: "Empleado",
  CIUDADANO: "Ciudadano",
};

const ESTADO_DESDE_API: Record<EstadoApi, AuthStatus> = {
  APROBADO: "Activo",
  PENDIENTE: "Pendiente",
  RECHAZADO: "Rechazado",
  SUSPENDIDO: "Suspendido",
};

function estadoDesdeApi(estado: EstadoApi | undefined): AuthStatus {
  if (estado) {
    return ESTADO_DESDE_API[estado];
  }
  return "Activo";
}

export function usuarioDesdeApi(u: UsuarioApi): AuthUser {
  return {
    id: String(u.id),
    name: u.nombre,
    email: u.email,
    role: ROL_DESDE_API[u.rol],
    status: estadoDesdeApi(u.estado),
    createdAt: u.createdAt ?? "",
    debeCambiarPassword: u.debeCambiarPassword ?? false,
  };
}
