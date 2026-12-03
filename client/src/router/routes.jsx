import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAdmin } from "../context/AdminContext";
import HomePage from "../pages/HomePage";
import { useSessionStore } from "../store/session";
import { redireccionPorCambioPassword, RUTA_CAMBIO_PASSWORD } from "../lib/cambioPassword";

const CiudadanoPage = lazy(() => import("../pages/CiudadanoPage"));
const LoginRegisterPage = lazy(() => import("../pages/LoginRegisterPage"));
const ResetPasswordPage = lazy(() => import("../pages/ResetPasswordPage"));
const CambioPasswordPage = lazy(() => import("../pages/CambioPasswordPage"));

const AdminLayout = lazy(() => import("../pages/AdminLayout"));
const ContactoPage = lazy(() => import("../pages/ContactoPage"));
const LegalPage = lazy(() => import("../pages/LegalPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const AdminDashboard = lazy(() => import("../components/admin/Dashboard"));
const ProfilePage = lazy(() => import("../pages/ProfilePage"));
const Solicitudes = lazy(() => import("../components/admin/Solicitudes"));
const UserTable = lazy(() => import("../components/admin/UserTable"));
const TramitesManager = lazy(() => import("../components/admin/TramitesManager"));
const MesasManager = lazy(() => import("../components/admin/MesasManager"));
const Documentos = lazy(() => import("../components/admin/Documentos"));
const ReportsPage = lazy(() => import("../components/admin/ReportsPage"));
const CalificacionPage = lazy(() => import("../components/admin/CalificacionPage"));
const ModeloChatPage = lazy(() => import("../components/admin/ModeloChatPage"));

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper text-muted text-sm uppercase tracking-widest">
      Cargando…
    </div>
  );
}

function Lazy({ children }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

// Con el cambio de contraseña pendiente no se entra a ninguna otra pantalla.
function CambioPasswordGuard() {
  const usuario = useSessionStore((state) => state.usuario);
  const location = useLocation();
  const destino = redireccionPorCambioPassword({ usuario, pathname: location.pathname });
  return destino ? <Navigate to={destino} replace /> : <Outlet />;
}

function StaffRoute() {
  const { user, userRole } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (userRole !== "SUPERUSUARIO" && userRole !== "ADMINISTRADOR") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function PermissionRoute({ permission }) {
  const { can } = useAdmin();
  const location = useLocation();

  if (!can(permission)) {
    return <Navigate to="/admin" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default function AppRoutes({ location }) {
  return (
    <Routes location={location}>
      <Route element={<CambioPasswordGuard />}>
        <Route path={RUTA_CAMBIO_PASSWORD} element={<Lazy><CambioPasswordPage /></Lazy>} />
        <Route path="/" element={<HomePage />} />
        <Route path="/chat" element={<Lazy><CiudadanoPage /></Lazy>} />
        <Route path="/login" element={<Lazy><LoginRegisterPage /></Lazy>} />
        <Route path="/restablecer" element={<Lazy><ResetPasswordPage /></Lazy>} />

        <Route path="/terminos" element={<Lazy><LegalPage type="terms" /></Lazy>} />
        <Route path="/privacidad" element={<Lazy><LegalPage type="privacy" /></Lazy>} />

        <Route path="/contacto" element={<Lazy><ContactoPage /></Lazy>} />
        <Route path="/soporte" element={<Lazy><ContactoPage /></Lazy>} />
        <Route path="/perfil" element={<Lazy><ProfilePage /></Lazy>} />

        <Route element={<StaffRoute />}>
          <Route path="/admin" element={<Lazy><AdminLayout /></Lazy>}>
            <Route element={<PermissionRoute permission="dashboard" />}>
              <Route index element={<Lazy><AdminDashboard /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="solicitudes" />}>
              <Route path="solicitudes" element={<Lazy><Solicitudes /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="tramites" />}>
              <Route path="tramites" element={<Lazy><TramitesManager /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="mesas" />}>
              <Route path="mesas" element={<Lazy><MesasManager /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="usuarios" />}>
              <Route path="usuarios" element={<Lazy><UserTable /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="documentos" />}>
              <Route path="documentos" element={<Lazy><Documentos /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="calificaciones" />}>
              <Route path="calificaciones" element={<Lazy><CalificacionPage /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="reportes" />}>
              <Route path="reportes" element={<Lazy><ReportsPage /></Lazy>} />
            </Route>
            <Route element={<PermissionRoute permission="modelo_chat" />}>
              <Route path="modelo-chat" element={<Lazy><ModeloChatPage /></Lazy>} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Lazy><NotFoundPage /></Lazy>} />
      </Route>
    </Routes>
  );
}
