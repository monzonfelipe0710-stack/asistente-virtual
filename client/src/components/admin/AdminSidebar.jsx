import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAdmin } from "../../context/AdminContext";
import { useAuth } from "../../context/AuthContext";
import { roleLabel } from "../../lib/roles";
import Modal from "../common/Modal";

const sections = [
  {
    title: "PRINCIPAL",
    items: [
      {
        to: "/admin",
        label: "Resumen",
        perm: "dashboard",
        icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1h-2z",
      },
      {
        to: "/admin/solicitudes",
        label: "Solicitudes",
        perm: "solicitudes",
        icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
      },
      {
        to: "/admin/tramites",
        label: "Trámites",
        perm: "tramites",
        icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
      },
    ],
  },
  {
    title: "GESTIÓN",
    items: [
      {
        to: "/admin/mesas",
        label: "Mesas de entrada",
        perm: "mesas",
        icon: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 11h.01M15 11h.01",
      },
      {
        to: "/admin/usuarios",
        label: "Usuarios",
        perm: "usuarios",
        icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
      },
      {
        to: "/admin/documentos",
        label: "Documentos",
        perm: "documentos",
        icon: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
      },
    ],
  },
  {
    title: "SISTEMA",
    items: [
      {
        to: "/admin/calificaciones",
        label: "Calificaciones",
        perm: "calificaciones",
        icon: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
      },
      {
        to: "/admin/reportes",
        label: "Reportes",
        perm: "reportes",
        icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
      },
      {
        to: "/admin/modelo-chat",
        label: "Modelo de chat",
        perm: "modelo_chat",
        icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
      },
    ],
  },
];

function SidebarIcon({ path, className = "" }) {
  return (
    <svg
      className={`w-5 h-5 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={path} />
    </svg>
  );
}

export default function AdminSidebar({ open, onToggle }) {
  const { can, role } = useAdmin();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const isLinkActive = (link) =>
    location.pathname === link.to ||
    (link.to !== "/admin" && location.pathname.startsWith(link.to));

  function handleLogout() {
    setLogoutOpen(false);
    logout();
  }

  return (
    <aside
      id="admin-sidebar"
      className={`fixed top-0 left-0 bottom-0 z-40 flex flex-col overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${isMobile && !open ? "-translate-x-full" : ""}`}
      style={{
        backgroundColor: "var(--sidebar-bg)",
        borderRight: "1px solid var(--sidebar-border)",
        width: open ? "var(--sidebar-width)" : "var(--sidebar-collapsed-width)",
        height: "100vh",
      }}
      role="navigation"
      aria-label="Panel de administración"
    >
      <div
        className="flex items-center shrink-0 border-b overflow-hidden"
        style={{
          height: "72px",
          padding: open ? "0 16px 0 20px" : "0 16px",
          justifyContent: open ? "space-between" : "center",
          borderColor: "var(--sidebar-border)",
        }}
      >
        {!open ? (
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-11 h-11 rounded-xl cursor-pointer transition-transform duration-150 hover:scale-105"
            aria-label="Expandir barra lateral"
            title="Expandir barra lateral"
          >
            <img src="/chatap-logo.svg" alt="" aria-hidden="true" draggable={false} className="h-11 w-11 shrink-0 object-contain select-none" />
          </button>
        ) : (
          <>
            <div className="flex items-center gap-1.5 min-w-0">
              <img src="/chatap-logo.svg" alt="" aria-hidden="true" draggable={false} className="h-11 w-11 shrink-0 object-contain select-none" />
              <div className="flex flex-col min-w-0 leading-tight">
                <span className="text-sm font-bold text-white tracking-tight truncate">ChatAP</span>
                <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-widest mt-0.5">Admin</span>
              </div>
            </div>
            <button
              onClick={onToggle}
              className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 cursor-pointer transition-colors duration-200 hover:bg-white/10 ml-auto"
              style={{ color: "var(--sidebar-text)" }}
              aria-label="Ocultar barra lateral"
              title="Ocultar barra lateral"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" style={{ padding: "20px 0" }}>
        {sections.map((section) => {
          const visible = section.items.filter((item) => can(item.perm));
          if (!visible.length) return null;
          return (
            <div key={section.title} style={{ marginBottom: "24px" }}>
              <p
                className="h-[18px] mb-1.5 text-[10px] font-semibold uppercase tracking-widest overflow-hidden whitespace-nowrap transition-opacity duration-300"
                style={{
                  color: "var(--sidebar-section-text)",
                  opacity: open ? 1 : 0,
                  paddingLeft: "20px",
                }}
              >
                {section.title}
              </p>
              <div className="flex flex-col" style={{ rowGap: "6px" }}>
                {visible.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === "/admin"}
                    className={({ isActive }) =>
                      [
                        "group side-nav-link relative flex items-center rounded-xl no-underline",
                        "transition-colors duration-200",
                        isActive ? "font-semibold" : "font-medium",
                        !open && "sidebar-tooltip",
                      ].join(" ")
                    }
                    style={({ isActive }) => ({
                      backgroundColor: isActive ? "var(--sidebar-active-bg)" : "transparent",
                      color: isActive ? "var(--sidebar-active-text)" : "var(--sidebar-text)",
                      padding: open ? "12px 20px" : "12px 0",
                      columnGap: open ? "14px" : "0",
                      justifyContent: open ? "flex-start" : "center",
                    })}
                    data-tooltip={!open ? link.label : undefined}
                    onMouseEnter={(e) => {
                      if (!isLinkActive(link)) {
                        e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
                        e.currentTarget.style.color = "var(--sidebar-text-hover)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isLinkActive(link)) {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "var(--sidebar-text)";
                      }
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                            style={{ backgroundColor: "var(--sidebar-active-text)" }}
                          />
                        )}
                        <span className="relative shrink-0">
                          <span
                            className="nav-icon-ring pointer-events-none absolute left-1/2 top-1/2 w-[150%] h-[150%] rounded-full"
                            style={{ border: "2px solid var(--sidebar-active-bg)" }}
                          />
                          <SidebarIcon path={link.icon} className="nav-icon" />
                        </span>
                        <span
                          className={`truncate text-sm whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-200 ${
                            open ? "opacity-100 max-w-40" : "opacity-0 max-w-0"
                          }`}
                        >
                          {link.label}
                        </span>
                        {/* Colapsado se oculta: su ml-auto absorbería el espacio libre y
                            correría el ícono del ítem activo hacia la izquierda. */}
                        {isActive && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              open ? "ml-auto" : "hidden"
                            }`}
                            style={{ backgroundColor: "var(--sidebar-active-text)" }}
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t shrink-0" style={{ borderColor: "var(--sidebar-border)" }}>
        {open && user && (
          <div className="flex items-center gap-3 px-5 py-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-deep text-paper text-[11px] font-bold uppercase shrink-0">
              {user.name?.[0] || "?"}
            </span>
            <span className="min-w-0 flex flex-col leading-tight">
              <span className="text-xs font-semibold text-white truncate">{user.name}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                {roleLabel(role)}
              </span>
            </span>
          </div>
        )}
        <div className="flex flex-col" style={{ rowGap: "2px", padding: "12px 0" }}>
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className={`group side-nav-link flex items-center rounded-lg cursor-pointer transition-colors duration-200 border-0 bg-transparent w-full ${!open && "sidebar-tooltip"}`}
            style={{
              color: "var(--sidebar-text)",
              padding: open ? "12px 20px" : "12px 0",
              columnGap: open ? "14px" : "0",
              justifyContent: open ? "flex-start" : "center",
            }}
            data-tooltip={!open ? "Cerrar sesión" : undefined}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
              e.currentTarget.style.color = "var(--sidebar-text-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "var(--sidebar-text)";
            }}
          >
            <span className="relative shrink-0">
              <SidebarIcon path="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" className="nav-icon" />
            </span>
            <span
              className={`text-xs font-semibold uppercase tracking-wide truncate whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-200 ${
                open ? "opacity-100 max-w-40" : "opacity-0 max-w-0"
              }`}
            >
              Cerrar sesión
            </span>
          </button>
          {!open ? (
            // Colapsada, el último botón expande la barra: la flecha de "Volver
            // al inicio" sin texto no dejaba claro cómo recuperarla.
            <button
              type="button"
              onClick={onToggle}
              aria-label="Expandir barra lateral"
              className="group side-nav-link sidebar-tooltip flex items-center justify-center rounded-lg cursor-pointer transition-colors duration-200 border-0 bg-transparent w-full"
              style={{ color: "var(--sidebar-text)", padding: "12px 0" }}
              data-tooltip="Expandir barra lateral"
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
                e.currentTarget.style.color = "var(--sidebar-text-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.color = "var(--sidebar-text)";
              }}
            >
              <span className="relative shrink-0">
                <SidebarIcon path="M13 5l7 7-7 7M5 5l7 7-7 7" className="nav-icon" />
              </span>
            </button>
          ) : (
          <NavLink
            to="/"
            className={() =>
              ["group side-nav-link flex items-center rounded-lg no-underline transition-colors duration-200", !open && "sidebar-tooltip"].join(" ")
            }
            style={({ isActive }) => ({
              color: isActive ? "var(--sidebar-text-hover)" : "var(--sidebar-text)",
              backgroundColor: isActive ? "var(--sidebar-hover)" : "transparent",
              padding: open ? "12px 20px" : "12px 0",
              columnGap: open ? "14px" : "0",
              justifyContent: open ? "flex-start" : "center",
            })}
            data-tooltip={!open ? "Volver al inicio" : undefined}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
              e.currentTarget.style.color = "var(--sidebar-text-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "var(--sidebar-text)";
            }}
          >
            <span className="relative shrink-0">
              <SidebarIcon path="M10 19l-7-7m0 0l7-7m-7 7h18" className="nav-icon" />
            </span>
            <span
              className={`text-xs font-semibold uppercase tracking-wide truncate whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-200 ${
                open ? "opacity-100 max-w-40" : "opacity-0 max-w-0"
              }`}
            >
              Volver al inicio
            </span>
          </NavLink>
          )}
        </div>
      </div>

      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Cerrar sesión"
        confirmText="Cerrar sesión"
        confirmDanger
      >
        <p className="m-0">¿Seguro que querés salir del panel de administración?</p>
      </Modal>
    </aside>
  );
}
