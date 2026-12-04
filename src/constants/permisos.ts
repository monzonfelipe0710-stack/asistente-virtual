import type { AuthRole } from "@/types/auth";

export type Permission =
  | "dashboard"
  | "tramites"
  | "solicitudes"
  | "usuarios"
  | "calificaciones"
  | "reportes";

export const PERMISSIONS: Record<AuthRole, Permission[]> = {
  "Administración": [
    "dashboard",
    "solicitudes",
    "usuarios",
    "calificaciones",
    "reportes",
  ],
  Empleado: [
    "tramites",
    "calificaciones",
  ],
  Ciudadano: [],
};

export const rolesDePersonal: AuthRole[] = ["Administración", "Empleado"];
