import { createContext, useCallback, useContext, useMemo } from "react";
import { useAuth } from "./AuthContext";

const AdminContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const ROLES = ["SUPERUSUARIO", "ADMINISTRADOR", "CIUDADANO"];

// eslint-disable-next-line react-refresh/only-export-components
export const PERMISSIONS = {
  dashboard: {
    key: "dashboard",
    label: "Panel",
    desc: "Ver el resumen general del sistema.",
  },
  solicitudes: {
    key: "solicitudes",
    label: "Solicitudes",
    desc: "Revisar los trámites propuestos y publicarlos.",
  },
  tramites: {
    key: "tramites",
    label: "Trámites",
    desc: "Crear, editar y eliminar trámites.",
  },
  mesas: {
    key: "mesas",
    label: "Mesas de entrada",
    desc: "Ver y gestionar los lugares de atención de los trámites.",
  },
  usuarios: {
    key: "usuarios",
    label: "Usuarios",
    desc: "Gestionar las cuentas del sistema.",
  },
  documentos: {
    key: "documentos",
    label: "Documentos",
    desc: "Subir y quitar los archivos de cada trámite.",
  },
  calificaciones: {
    key: "calificaciones",
    label: "Calificaciones",
    desc: "Analizar las opiniones sobre las respuestas.",
  },
  reportes: {
    key: "reportes",
    label: "Reportes",
    desc: "Exportar métricas de consultas.",
  },
  modelo_chat: {
    key: "modelo_chat",
    label: "Modelo de chat",
    desc: "Elegir el modelo de IA que responde y revisar su historial.",
  },
};

export const PERMISSION_LABELS = PERMISSIONS;

const ROLE_PERMISSIONS = {
  SUPERUSUARIO: [
    "dashboard",
    "solicitudes",
    "mesas",
    "usuarios",
    "calificaciones",
    "reportes",
    "modelo_chat",
  ],
  ADMINISTRADOR: [
    "dashboard",
    "tramites",
    "mesas",
    "documentos",
    "calificaciones",
    "reportes",
  ],
  CIUDADANO: [],
};

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase();
}

// eslint-disable-next-line react-refresh/only-export-components
export function permissionsForRole(role) {
  const keys = ROLE_PERMISSIONS[normalizeRole(role)] || [];
  return keys.map((key) => PERMISSIONS[key] || { key, label: key, desc: "" });
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin debe usarse dentro de AdminProvider");
  return ctx;
}

export function AdminProvider({ children }) {
  const { user, userRole } = useAuth();
  const normalizedRole = normalizeRole(userRole);
  const role = ROLES.includes(normalizedRole) ? normalizedRole : "CIUDADANO";

  const permissions = useMemo(
    () => permissionsForRole(role),
    [role]
  );

  const permissionKeys = useMemo(
    () => permissions.map((permission) => permission.key),
    [permissions]
  );

  const hasPermission = useCallback(
    (permission) => permissionKeys.includes(permission),
    [permissionKeys]
  );

  const can = useCallback(
    (permission) => hasPermission(permission),
    [hasPermission]
  );

  const isSuperUser = role === "SUPERUSUARIO";
  const isAdminUser = role === "ADMINISTRADOR";
  const isAdmin = isSuperUser || isAdminUser;

  const value = useMemo(
    () => ({
      user,
      userRole,
      role,
      can,
      permissions,
      permissionKeys,
      hasPermission,
      isSuperUser,
      isAdminUser,
      isAdmin,
      canAccessAdmin: Boolean(user) && isAdmin,
    }),
    [user, userRole, role, can, permissions, permissionKeys, hasPermission, isSuperUser, isAdminUser, isAdmin]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
