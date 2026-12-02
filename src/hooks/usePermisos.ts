import { useAuth } from "@/estado/AuthContext";
import type { AuthRole } from "@/servicios/auth";
import { PERMISSIONS, type Permission } from "@/constantes/permisos";

export function usePermisos() {
  const { userRole } = useAuth();
  const role: AuthRole = userRole ?? "Ciudadano";

  function can(permiso: Permission) {
    return PERMISSIONS[role].includes(permiso);
  }

  return { role, can };
}
