import { useCallback, useEffect, useMemo, useState } from "react";
import { listar, crear, actualizar, eliminar } from "../../services/mesas";
import { listar as listarSectores } from "../../services/sectores";
import { misSectores } from "../../services/usuarios";
import { useAdmin } from "../../context/AdminContext";
import { apiErrorMessage } from "../../lib/api";
import { useToast } from "../common/Toast";
import Modal from "../common/Modal";
import { TableSkeleton } from "./Skeleton";
import { Badge, EmptyState, Field, PageHeader, SearchInput } from "./ui";

function valorLimpio(valor) {
  const texto = String(valor ?? "").trim();
  return texto || undefined;
}

function MesaFormModal({ mesa = null, sectores, onClose, onSaved }) {
  const addToast = useToast();
  const { isSuperUser } = useAdmin();
  const esEdicion = Boolean(mesa?.id);
  const [form, setForm] = useState(() => ({
    nombre: mesa?.nombre || "",
    direccion: mesa?.direccion || "",
    localidad: mesa?.localidad || "",
    horario: mesa?.horario || "",
    telefono: mesa?.telefono || "",
    email: mesa?.email || "",
    esGeneral: Boolean(mesa?.esGeneral),
    sectorId: mesa?.sectorId != null ? String(mesa.sectorId) : "",
  }));
  const [saving, setSaving] = useState(false);

  function cambiar(event) {
    const { name, value, checked, type } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!isSuperUser) {
      const cambios = Object.fromEntries(
        ["horario", "telefono", "email"]
          .map((campo) => [campo, valorLimpio(form[campo])])
          .filter(([, valor]) => valor !== undefined)
      );
      if (!Object.keys(cambios).length) {
        addToast("Completá al menos un dato. Los campos no se pueden vaciar.", "error");
        return;
      }
      setSaving(true);
      try {
        await actualizar(mesa.id, cambios);
        addToast("Datos de contacto actualizados.", "success");
        onSaved?.();
      } catch (err) {
        addToast(apiErrorMessage(err), "error");
      } finally {
        setSaving(false);
      }
      return;
    }

    if (valorLimpio(form.nombre)?.length < 2) {
      addToast("El nombre debe tener al menos 2 caracteres.", "error");
      return;
    }
    if (!form.esGeneral && !form.sectorId) {
      addToast("Elegí un sector o marcá la mesa como general.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nombre: valorLimpio(form.nombre),
        direccion: valorLimpio(form.direccion),
        localidad: valorLimpio(form.localidad),
        horario: valorLimpio(form.horario),
        telefono: valorLimpio(form.telefono),
        email: valorLimpio(form.email),
        esGeneral: form.esGeneral,
        sectorId: form.esGeneral ? null : Number(form.sectorId),
      };
      if (esEdicion) await actualizar(mesa.id, payload);
      else await crear(payload);
      addToast(esEdicion ? "Mesa actualizada." : "Mesa creada.", "success");
      onSaved?.();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm animate-fade-in p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mesa-form-title"
        className="card card-border w-full max-w-xl max-h-[92dvh] flex flex-col animate-scale-in outline-none"
      >
        <div className="px-5 py-4 border-b border-line flex items-center justify-between shrink-0">
          <h2 id="mesa-form-title" className="text-sm font-semibold text-ink m-0">
            {!isSuperUser ? "Editar datos de contacto" : esEdicion ? "Editar mesa de entrada" : "Nueva mesa de entrada"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:text-ink hover:bg-mist cursor-pointer bg-transparent border-none"
            aria-label="Cerrar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="px-5 py-5 overflow-y-auto space-y-4">
          {!isSuperUser && (
            <p className="text-xs text-muted m-0">
              Solo podés actualizar el horario, el teléfono y el correo. Los campos vacíos no se modifican.
            </p>
          )}
          {isSuperUser && (
            <Field label="Nombre *" htmlFor="mesa-nombre">
              <input
                id="mesa-nombre"
                name="nombre"
                value={form.nombre}
                onChange={cambiar}
                className="input-field text-sm"
                placeholder="Ej: Mesa de Entradas Central"
                maxLength={120}
              />
            </Field>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isSuperUser && (
              <>
                <Field label="Dirección" htmlFor="mesa-direccion">
                  <input id="mesa-direccion" name="direccion" value={form.direccion} onChange={cambiar} className="input-field text-sm" placeholder="Ej: Av. Sarmiento 1200" />
                </Field>
                <Field label="Localidad" htmlFor="mesa-localidad">
                  <input id="mesa-localidad" name="localidad" value={form.localidad} onChange={cambiar} className="input-field text-sm" placeholder="Ej: Formosa" />
                </Field>
              </>
            )}
            <Field label="Horario de atención" htmlFor="mesa-horario">
              <input id="mesa-horario" name="horario" value={form.horario} onChange={cambiar} className="input-field text-sm" placeholder="Ej: Lun a vie, 8 a 13" maxLength={150} />
            </Field>
            <Field label="Teléfono" htmlFor="mesa-telefono">
              <input id="mesa-telefono" name="telefono" value={form.telefono} onChange={cambiar} className="input-field text-sm" placeholder="Ej: 370 4220000" maxLength={80} />
            </Field>
          </div>

          <Field label="Correo electrónico" htmlFor="mesa-email">
            <input id="mesa-email" name="email" type="email" value={form.email} onChange={cambiar} className="input-field text-sm" placeholder="Ej: mesa@formosa.gov.ar" maxLength={120} />
          </Field>

          {isSuperUser && (
            <div className="border-t border-line pt-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="esGeneral"
                checked={form.esGeneral}
                onChange={cambiar}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-brand)] cursor-pointer"
              />
              <span className="text-xs text-ink">
                Es una mesa general
                <span className="block text-[11px] text-muted mt-0.5">
                  Se puede asignar a trámites de cualquier sector.
                </span>
              </span>
            </label>

            <Field
              label="Sector"
              htmlFor="mesa-sector"
              hint={form.esGeneral ? "No hace falta: la mesa es general." : "La mesa podrá usarse en trámites de este sector."}
            >
              <select
                id="mesa-sector"
                name="sectorId"
                value={form.sectorId}
                onChange={cambiar}
                disabled={form.esGeneral}
                className="input-field text-sm disabled:opacity-50"
              >
                <option value="">Seleccioná un sector…</option>
                {sectores.map((sector) => (
                  <option key={sector.id} value={String(sector.id)}>{sector.nombre}</option>
                ))}
              </select>
            </Field>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button type="button" onClick={onClose} className="btn-ghost text-xs" disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary text-xs" disabled={saving}>
              {saving ? "Guardando…" : esEdicion ? "Guardar cambios" : "Crear mesa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MesasManager() {
  const addToast = useToast();
  const { isSuperUser } = useAdmin();
  const [mesas, setMesas] = useState([]);
  const [sectores, setSectores] = useState([]);
  const [sectoresDelUsuario, setSectoresDelUsuario] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [eliminando, setEliminando] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [lista, sectoresUsuario] = await Promise.all([
        listar(),
        isSuperUser ? listarSectores() : misSectores(),
      ]);
      setMesas(Array.isArray(lista) ? lista : []);
      if (isSuperUser) {
        setSectores(Array.isArray(sectoresUsuario) ? sectoresUsuario : []);
      } else {
        setSectoresDelUsuario(
          Array.isArray(sectoresUsuario) ? sectoresUsuario.map((sector) => Number(sector.id)) : []
        );
      }
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isSuperUser]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  const filtradas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mesas;
    return mesas.filter((mesa) =>
      `${mesa.nombre || ""} ${mesa.localidad || ""} ${mesa.sector?.nombre || ""}`.toLowerCase().includes(q)
    );
  }, [mesas, query]);

  function abrirNueva() {
    setEditando(null);
    setFormOpen(true);
  }

  async function confirmarEliminacion() {
    const mesa = eliminando;
    setEliminando(null);
    if (!mesa) return;
    try {
      await eliminar(mesa.id);
      addToast("Mesa eliminada.", "info");
      await cargar();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Mesas de entrada"
        description="Registrá las oficinas donde se hacen los trámites. El asistente las muestra como lugar de atención."
      >
        {isSuperUser && (
          <button type="button" onClick={abrirNueva} className="btn-primary text-xs">
            + Nueva mesa
          </button>
        )}
      </PageHeader>

      {!isSuperUser && (
        <div className="card card-border px-4 py-3 mb-5 flex items-start gap-2">
          <svg className="w-4 h-4 mt-0.5 shrink-0 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-xs text-muted m-0">
            Podés actualizar horario, teléfono y correo de las mesas habilitadas de tu sector. El resto de la gestión corresponde al administrador.
          </p>
        </div>
      )}

      {error && (
        <div className="card card-border px-4 py-3 mb-5 text-sm text-bad flex flex-wrap items-center gap-2">
          <span>{error}</span>
          <button type="button" onClick={cargar} className="font-semibold underline underline-offset-2 cursor-pointer bg-transparent border-none text-bad">
            Reintentar
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <SearchInput
          id="mesas-search"
          value={query}
          onChange={setQuery}
          placeholder="Buscar mesa o sector…"
        />
        <span className="text-xs text-muted m-0">{filtradas.length} mesa(s)</span>
      </div>

      <div className="card card-border overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : filtradas.length === 0 ? (
          <EmptyState
            title="No hay mesas"
            description={query ? "No encontramos mesas con esa búsqueda." : "Todavía no se cargaron mesas de entrada."}
            action={
              isSuperUser && !query ? (
                <button type="button" onClick={abrirNueva} className="btn-primary text-xs">Crear la primera</button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-mist/60 text-[10px] font-bold uppercase tracking-widest text-muted">
                  <th scope="col" className="px-5 py-3">Mesa</th>
                  <th scope="col" className="px-5 py-3">Sector</th>
                  <th scope="col" className="px-5 py-3">Localidad</th>
                  <th scope="col" className="px-5 py-3">Atención</th>
                  <th scope="col" className="px-5 py-3">Contacto</th>
                  <th scope="col" className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtradas.map((mesa) => (
                  <tr key={mesa.id} className="hover:bg-mist/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{mesa.nombre}</span>
                        {mesa.esGeneral && <Badge tone="bg-brand/10 text-brand">General</Badge>}
                      </div>
                      {mesa.direccion && <span className="block text-[11px] text-faint mt-0.5">{mesa.direccion}</span>}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">{mesa.sector?.nombre || "—"}</td>
                    <td className="px-5 py-3.5 text-xs text-muted">{mesa.localidad || "—"}</td>
                    <td className="px-5 py-3.5 text-xs text-muted">{mesa.horario || "—"}</td>
                    <td className="px-5 py-3.5 text-xs text-muted">
                      {mesa.telefono && <span className="block">{mesa.telefono}</span>}
                      {mesa.email && <span className="block text-[11px] text-faint break-all">{mesa.email}</span>}
                      {!mesa.telefono && !mesa.email && "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {(isSuperUser || (
                        !mesa.esGeneral &&
                        mesa.sectorId != null &&
                        sectoresDelUsuario.includes(Number(mesa.sectorId))
                      )) && (
                        <button
                          type="button"
                          onClick={() => { setEditando(mesa); setFormOpen(true); }}
                          className="min-h-10 px-3 text-xs font-semibold text-brand-deep bg-transparent border-none cursor-pointer hover:underline"
                        >
                          Editar
                        </button>
                      )}
                      {isSuperUser && (
                          <button
                            type="button"
                            onClick={() => setEliminando(mesa)}
                            className="min-h-10 px-3 text-xs font-semibold text-bad bg-transparent border-none cursor-pointer hover:underline"
                          >
                            Eliminar
                          </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <MesaFormModal
          key={editando?.id ?? "nueva"}
          mesa={editando}
          sectores={sectores}
          onClose={() => { setFormOpen(false); setEditando(null); }}
          onSaved={async () => { setFormOpen(false); setEditando(null); await cargar(); }}
        />
      )}

      <Modal
        open={eliminando !== null}
        onClose={() => setEliminando(null)}
        onConfirm={confirmarEliminacion}
        title="Eliminar mesa de entrada"
        confirmText="Eliminar"
        confirmDanger
      >
        <p className="m-0">
          ¿Eliminar la mesa <strong>{eliminando?.nombre}</strong>? No se puede si tiene trámites asociados.
        </p>
      </Modal>
    </div>
  );
}
