import { useSesionActual } from "@/hooks/use-sesion";
import type { AuthRole } from "@/types/auth";
import { PERMISSIONS, type Permission } from "@/constants/permisos";

export function usePermisos() {
  const { userRole } = useSesionActual();
  const role: AuthRole = userRole ?? "Ciudadano";

  function can(permiso: Permission) {
    return PERMISSIONS[role].includes(permiso);
  }

  return { role, can };
}
