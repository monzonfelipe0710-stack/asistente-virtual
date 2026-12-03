import { useEffect, useRef, useState } from "react";
import {
  obtener,
  eliminar as eliminarTramite,
} from "../../services/tramites";
import {
  listar as listarDocumentos,
  subir,
  eliminar as eliminarDocumento,
  obtenerUrlDescarga,
  obtenerUrlDescargaAutenticada,
} from "../../services/documentos";
import { abrirDocumento } from "../../lib/descargaDocumento";
import { apiErrorMessage } from "../../lib/api";
import { useToast } from "../common/Toast";
import Modal from "../common/Modal";
import { CardSkeleton } from "./Skeleton";
import { formatDate } from "../../utils/date";
import { Badge, KeyValue } from "./ui";
import useDialogA11y from "../../hooks/useDialogA11y";

const MAX_FILE = 10 * 1024 * 1024;
const TIPOS_OK = ["pdf", "docx"];

function formatCosto(costo, vacio = "—") {
  if (costo == null || costo === "") return vacio;
  const numero = Number(costo);
  if (!Number.isFinite(numero)) return vacio;
  return `$ ${numero.toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
}

function extensionDe(nombre = "") {
  const partes = String(nombre).split(".");
  return partes.length > 1 ? partes.pop().toLowerCase() : "";
}

export default function TramiteDetail({
  tramiteId,
  onClose,
  onChanged,
  onEdit,
  onAceptar,
  onRechazar,
  trabajando = false,
}) {
  const addToast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tramite, setTramite] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [docName, setDocName] = useState("");
  const [deleteDoc, setDeleteDoc] = useState(null);
  const fileRef = useRef(null);
  const dialogRef = useRef(null);
  useDialogA11y(dialogRef, { onClose });

  const puedeEditar = Boolean(onEdit);
  const puedeAprobar = Boolean(onAceptar || onRechazar);

  async function cargar() {
    try {
      const [t, docs] = await Promise.all([
        obtener(tramiteId),
        listarDocumentos(tramiteId),
      ]);
      setTramite(t);
      setDocumentos(Array.isArray(docs) ? docs : []);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const [t, docs] = await Promise.all([
          obtener(tramiteId),
          listarDocumentos(tramiteId),
        ]);
        if (!activo) return;
        setTramite(t);
        setDocumentos(Array.isArray(docs) ? docs : []);
      } catch (err) {
        if (activo) setError(apiErrorMessage(err));
      } finally {
        if (activo) setLoading(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [tramiteId]);

  async function handleUpload(event) {
    event.preventDefault();
    const archivo = fileRef.current?.files?.[0];
    if (!archivo) {
      addToast("Elegí un archivo PDF o DOCX.", "error");
      return;
    }
    if (!TIPOS_OK.includes(extensionDe(archivo.name))) {
      addToast("Solo se permiten archivos PDF o DOCX.", "error");
      return;
    }
    if (archivo.size > MAX_FILE) {
      addToast("El archivo supera los 10 MB.", "error");
      return;
    }
    setUploading(true);
    try {
      await subir(tramiteId, { archivo, nombre: docName.trim() || undefined });
      addToast("Documento subido.", "success");
      setDocName("");
      if (fileRef.current) fileRef.current.value = "";
      await cargar();
      onChanged?.();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    } finally {
      setUploading(false);
    }
  }

  async function descargar(doc) {
    try {
      await abrirDocumento(
        { tramiteId: tramite?.id, documento: doc, publicado: Boolean(tramite?.publicado) },
        { urlPublica: obtenerUrlDescarga, urlAutenticada: obtenerUrlDescargaAutenticada }
      );
    } catch (err) {
      addToast(err?.isAxiosError ? apiErrorMessage(err) : err.message, "error");
    }
  }

  async function confirmDeleteDoc() {
    const doc = deleteDoc;
    setDeleteDoc(null);
    try {
      await eliminarDocumento(tramiteId, doc.id);
      addToast("Documento eliminado.", "info");
      await cargar();
      onChanged?.();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    }
  }

  async function confirmDeleteTramite() {
    if (!tramite) return;
    try {
      await eliminarTramite(tramite.id);
      addToast("Trámite eliminado.", "info");
      onChanged?.();
      onClose?.();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    }
  }

  const requisitos = tramite?.requisitos || [];
  const mesas = tramite?.mesas || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in p-3 sm:p-5">
      <div
        ref={dialogRef}
        className="card card-border w-full max-w-5xl max-h-[92dvh] flex flex-col animate-scale-in overflow-hidden outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tramite-detalle-title"
        tabIndex={-1}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-line flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone={tramite?.publicado ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}>
                {tramite?.publicado ? "Publicado" : "Pendiente de publicación"}
              </Badge>
              {tramite?.sector?.nombre && <Badge tone="bg-brand-deep/10 text-brand-deep">{tramite.sector.nombre}</Badge>}
            </div>
            <h2 id="tramite-detalle-title" className="display-3 text-ink m-0 uppercase leading-none">
              {tramite?.nombre || "Detalle del trámite"}
            </h2>
            {tramite?.descripcion && (
              <p className="text-xs text-muted m-0 mt-2 max-w-3xl leading-relaxed">{tramite.descripcion}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:text-ink hover:bg-mist cursor-pointer bg-transparent border-none shrink-0"
            aria-label="Cerrar detalle"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5">
          {loading ? (
            <CardSkeleton lines={5} />
          ) : error || !tramite ? (
            <div className="rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad">
              {error || "No se encontró el trámite."}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-5">
                <section className="rounded-xl border border-line bg-soft/30 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-ink m-0 mb-3">Requisitos</h3>
                  {requisitos.length === 0 ? (
                    <p className="text-xs text-muted m-0">Sin requisitos cargados.</p>
                  ) : (
                    <ul className="m-0 p-0 list-none space-y-2">
                      {requisitos.map((requisito) => (
                        <li key={requisito.id} className="rounded-lg border border-line bg-paper px-3 py-2.5">
                          <p className="text-xs font-medium text-ink m-0">{requisito.descripcion}</p>
                          <p className="text-[11px] text-muted m-0 mt-1">
                            {requisito.dondeSeConsigue
                              ? `Dónde: ${requisito.dondeSeConsigue}`
                              : "Sin indicación de dónde conseguirlo"}
                            {requisito.costo != null && requisito.costo !== "" && ` · Costo: ${formatCosto(requisito.costo)}`}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-xl border border-line bg-soft/30 p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-ink m-0">Mesas de entrada</h3>
                    <span className="text-[11px] text-muted">{mesas.length} mesa(s)</span>
                  </div>
                  {mesas.length === 0 ? (
                    <p className="text-xs text-muted m-0">Sin mesas asignadas.</p>
                  ) : (
                    <ul className="m-0 p-0 list-none space-y-2">
                      {mesas.map((relacion) => {
                        const mesa = relacion.mesa;
                        return (
                          <li key={relacion.id || relacion.mesaId} className="rounded-lg border border-line bg-paper px-3 py-2.5">
                            <p className="text-xs font-medium text-ink m-0">{mesa?.nombre || `Mesa #${relacion.mesaId}`}</p>
                            <p className="text-[11px] text-muted m-0 mt-1">
                              {mesa?.esGeneral ? "General" : mesa?.sector?.nombre || "Sector"}
                              {mesa?.localidad ? ` · ${mesa.localidad}` : ""}
                              {mesa?.direccion ? ` · ${mesa.direccion}` : ""}
                            </p>
                            {(mesa?.horario || mesa?.telefono || mesa?.email) && (
                              <p className="text-[10px] text-faint m-0 mt-1">
                                {[mesa?.horario, mesa?.telefono, mesa?.email].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section className="rounded-xl border border-line bg-soft/30 p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-ink m-0">Documentos</h3>
                    <span className="text-[11px] text-muted">{documentos.length} archivo(s)</span>
                  </div>

                  {puedeEditar && (
                    <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-2 mb-4 pb-4 border-b border-line">
                      <div className="flex-1 min-w-36">
                        <label htmlFor="detalle-doc-nombre" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">
                          Nombre (opcional)
                        </label>
                        <input
                          id="detalle-doc-nombre"
                          value={docName}
                          onChange={(event) => setDocName(event.target.value)}
                          className="input-field text-sm"
                          placeholder="Ej: Formulario oficial"
                        />
                      </div>
                      <div className="flex-1 min-w-44">
                        <label htmlFor="detalle-doc-archivo" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">
                          Archivo (PDF/DOCX, ≤10 MB)
                        </label>
                        <input
                          id="detalle-doc-archivo"
                          ref={fileRef}
                          type="file"
                          accept=".pdf,.docx"
                          className="input-field text-sm file:mr-2 file:border-0 file:bg-transparent file:text-xs"
                        />
                      </div>
                      <button type="submit" className="btn-primary text-xs" disabled={uploading}>
                        {uploading ? "Subiendo…" : "Subir"}
                      </button>
                    </form>
                  )}

                  {documentos.length === 0 ? (
                    <p className="text-xs text-muted m-0">Todavía no hay documentos.</p>
                  ) : (
                    <ul className="m-0 p-0 list-none divide-y divide-line">
                      {documentos.map((doc) => (
                        <li key={doc.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink m-0 truncate">{doc.nombre}</p>
                            <p className="text-[10px] text-muted m-0 mt-0.5">
                              {doc.tipo?.toUpperCase() || "Archivo"} · {formatDate(doc.createdAt)}
                            </p>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => descargar(doc)}
                              className="px-2.5 py-1 text-[10px] font-semibold text-brand-deep bg-brand-deep/10 rounded-lg cursor-pointer hover:bg-brand-deep/20 transition-colors"
                            >
                              Descargar
                            </button>
                            {puedeEditar && (
                              <button
                                type="button"
                                onClick={() => setDeleteDoc(doc)}
                                className="px-2.5 py-1 text-[10px] font-semibold text-bad bg-bad/10 rounded-lg cursor-pointer hover:bg-bad/20 transition-colors"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <aside className="space-y-5">
                <section className="rounded-xl border border-line bg-soft/30 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-ink m-0 mb-3">Información</h3>
                  <dl className="m-0 space-y-2.5">
                    <KeyValue label="Encargado" value={tramite.encargado?.nombre || "—"} />
                    <KeyValue label="Sector" value={tramite.sector?.nombre || "—"} />
                    <KeyValue label="Costo" value={formatCosto(tramite.costo, "Sin costo")} />
                    <KeyValue label="Creado" value={formatDate(tramite.createdAt)} />
                    <KeyValue label="Actualizado" value={formatDate(tramite.updatedAt)} />
                  </dl>
                </section>

                <section className="rounded-xl border border-line bg-soft/30 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-ink m-0 mb-2">Identificador</h3>
                  <p className="font-mono text-[11px] text-muted m-0 break-all">#{tramite.id}</p>
                </section>
              </aside>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-line flex flex-wrap items-center justify-end gap-2 shrink-0 bg-paper">
          {puedeAprobar && (
            <>
              {/* El backend no tiene rechazo: un pendiente ya está sin publicar. */}
              {tramite?.publicado && (
                <button
                  type="button"
                  onClick={() => onRechazar?.(tramite)}
                  disabled={trabajando}
                  className="btn-ghost text-xs disabled:opacity-50"
                >
                  Despublicar
                </button>
              )}
              <button
                type="button"
                onClick={() => onAceptar?.(tramite)}
                disabled={trabajando || !tramite || tramite.publicado}
                className="btn-primary text-xs disabled:opacity-50"
              >
                {trabajando ? "Guardando…" : tramite?.publicado ? "Publicado" : "Aceptar y publicar"}
              </button>
            </>
          )}
          {!puedeAprobar && puedeEditar && (
            <>
              <button
                type="button"
                onClick={() => setDeleteDoc({ id: "tramite", nombre: tramite?.nombre })}
                className="px-3 py-2 text-xs font-semibold text-bad bg-bad/10 rounded-lg cursor-pointer hover:bg-bad/20 transition-colors disabled:opacity-50"
                disabled={trabajando}
              >
                Eliminar trámite
              </button>
              <button
                type="button"
                onClick={() => onEdit?.(tramite)}
                className="btn-ghost text-xs disabled:opacity-50"
                disabled={trabajando}
              >
                Editar
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className="btn-ghost text-xs">
            Cerrar
          </button>
        </div>
      </div>

      <Modal
        open={deleteDoc?.id === "tramite"}
        onClose={() => setDeleteDoc(null)}
        onConfirm={confirmDeleteTramite}
        title="Eliminar trámite"
        confirmText="Eliminar"
        confirmDanger
      >
        <p className="m-0">¿Seguro que querés eliminar “{deleteDoc?.nombre}”? Se borran también sus documentos y no se puede deshacer.</p>
      </Modal>

      <Modal
        open={deleteDoc != null && deleteDoc.id !== "tramite"}
        onClose={() => setDeleteDoc(null)}
        onConfirm={confirmDeleteDoc}
        title="Eliminar documento"
        confirmText="Eliminar"
        confirmDanger
      >
        <p className="m-0">¿Seguro que querés eliminar “{deleteDoc?.nombre}”?</p>
      </Modal>
    </div>
  );
}
