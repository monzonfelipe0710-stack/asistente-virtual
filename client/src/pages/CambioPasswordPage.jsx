import { useNavigate } from "react-router-dom";
import ChatBotAvatar from "../components/ChatBotAvatar";
import Footer from "../components/common/Footer";
import CambioPasswordForm from "../components/common/CambioPasswordForm";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/common/Toast";
import { inicioSegunRol } from "../lib/cambioPassword";

// Cambio obligatorio: la guardia del router trae acá mientras la cuenta tenga el cambio pendiente.
export default function CambioPasswordPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const toast = useToast();

  function continuar(usuario) {
    toast("Contraseña actualizada. Ya podés continuar.", "success");
    navigate(inicioSegunRol(usuario?.rol), { replace: true });
  }

  function salir() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-paper">
      <main id="contenido" aria-label="Cambio de contraseña obligatorio" className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="mb-4">
              <ChatBotAvatar size={64} reaction="idle" />
            </div>
            <h1 className="text-2xl font-bold text-ink m-0">Cambiá tu contraseña</h1>
            <p className="text-muted text-sm mt-1 m-0">
              Por seguridad, tenés que elegir una contraseña nueva antes de continuar.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-mist p-6 sm:p-8 shadow-soft">
            <CambioPasswordForm onChanged={continuar} submitLabel="Cambiar y continuar" />
            <button type="button" onClick={salir} className="mt-4 w-full text-sm font-semibold text-muted hover:text-ink cursor-pointer bg-transparent border-none">
              Cerrar sesión
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
