import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTramites } from "../../hooks/useTramites";
import { useAdmin } from "../../context/AdminContext";
import {
  listar as listarDocumentos,
  subir,
  eliminar,
  obtenerUrlDescarga,
  obtenerUrlDescargaAutenticada,
} from "../../services/documentos";
import { abrirDocumento } from "../../lib/descargaDocumento";
import { apiErrorMessage } from "../../lib/api";
import { useToast } from "../common/Toast";
import Modal from "../common/Modal";
import { CardSkeleton } from "./Skeleton";
import { Badge, EmptyState, PageHeader, SearchInput } from "./ui";
import { formatDate } from "../../utils/date";

const MAX_FILE = 10 * 1024 * 1024;
const TIPOS_OK = ["pdf", "docx"];

function extensionDe(nombre = "") {
  const partes = String(nombre).split(".");
  return partes.length > 1 ? partes.pop().toLowerCase() : "";
}

export default function Documentos() {
  const addToast = useToast();
  const { isSuperUser } = useAdmin();
  const { tramites, loading, error } = useTramites({ soloMisSectores: !isSuperUser });
  const [query, setQuery] = useState("");
  const [seleccion, setSeleccion] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docName, setDocName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleteDoc, setDeleteDoc] = useState(null);
  const fileRef = useRef(null);

  const tramiteId = seleccion ?? tramites[0]?.id ?? null;
  const tramite = tramites.find((item) => item.id === tramiteId) || null;

  const filtrados = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tramites;
    return tramites.filter((item) =>
      `${item.nombre || ""} ${item.sector?.nombre || ""}`.toLowerCase().includes(q)
    );
  }, [tramites, query]);

  const cargarDocs = useCallback(async () => {
    if (!tramiteId) {
      setLoadingDocs(false);
      return;
    }
    setLoadingDocs(true);
    try {
      const data = await listarDocumentos(tramiteId);
      setDocumentos(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
      setDocumentos([]);
    } finally {
      setLoadingDocs(false);
    }
  }, [tramiteId, addToast]);

  useEffect(() => {
    Promise.resolve().then(cargarDocs);
  }, [cargarDocs]);

  async function handleUpload(event) {
    event.preventDefault();
    const archivo = fileRef.current?.files?.[0];
    if (!tramiteId) return;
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
      await cargarDocs();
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

  async function confirmDelete() {
    const doc = deleteDoc;
    setDeleteDoc(null);
    try {
      await eliminar(tramiteId, doc.id);
      addToast("Documento eliminado.", "info");
      await cargarDocs();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Documentos"
        description="Subí los formularios y archivos que acompañan a cada trámite. Están disponibles para quienes consultan el asistente."
      >
        <Badge tone="bg-brand-deep/10 text-brand-deep">{tramites.length} trámites</Badge>
      </PageHeader>

      {loading ? (
        <CardSkeleton lines={6} />
      ) : error ? (
        <div className="rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad">{error}</div>
      ) : tramites.length === 0 ? (
        <div className="card card-border">
          <EmptyState title="No hay trámites" description="Primero creá un trámite para poder subir documentos." />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-5 items-start">
          <section className="card card-border p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-ink m-0 mb-3">Trámites</h2>
            <SearchInput
              id="documentos-search"
              value={query}
              onChange={setQuery}
              placeholder="Buscar trámite…"
            />
            <div className="mt-3 flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
              {filtrados.map((item) => {
                const activo = item.id === tramiteId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSeleccion(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                      activo
                        ? "border-brand bg-brand/5"
                        : "border-line bg-transparent hover:bg-mist/60"
                    }`}
                  >
                    <span className="block text-xs font-semibold text-ink truncate">{item.nombre}</span>
                    <span className="block text-[10px] text-muted mt-0.5 truncate">
                      {item.sector?.nombre || "Sin sector"}
                    </span>
                  </button>
                );
              })}
              {filtrados.length === 0 && (
                <p className="text-xs text-muted m-0 px-1 py-3">Ningún trámite coincide con la búsqueda.</p>
              )}
            </div>
          </section>

          <section className="card card-border overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge tone={tramite?.publicado ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}>
                    {tramite?.publicado ? "Publicado" : "Borrador"}
                  </Badge>
                  <span className="text-[11px] text-muted">{documentos.length} archivo(s)</span>
                </div>
                <h2 className="text-base font-semibold text-ink m-0 truncate">{tramite?.nombre}</h2>
              </div>
            </div>

            <form onSubmit={handleUpload} className="px-5 py-4 border-b border-line flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-40">
                <label htmlFor="docs-nombre" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">
                  Nombre (opcional)
                </label>
                <input
                  id="docs-nombre"
                  value={docName}
                  onChange={(event) => setDocName(event.target.value)}
                  className="input-field text-sm"
                  placeholder="Ej: Formulario oficial"
                />
              </div>
              <div className="flex-1 min-w-52">
                <label htmlFor="docs-archivo" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">
                  Archivo (PDF/DOCX, ≤10 MB)
                </label>
                <input
                  id="docs-archivo"
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx"
                  className="input-field text-sm file:mr-2 file:border-0 file:bg-transparent file:text-xs"
                />
              </div>
              <button type="submit" className="btn-primary text-xs" disabled={uploading || !tramiteId}>
                {uploading ? "Subiendo…" : "Subir documento"}
              </button>
            </form>

            <div className="px-5 py-4">
              {loadingDocs ? (
                <CardSkeleton lines={4} />
              ) : documentos.length === 0 ? (
                <EmptyState
                  title="Sin documentos"
                  description="Subí el primer archivo para este trámite."
                />
              ) : (
                <ul className="m-0 p-0 list-none divide-y divide-line">
                  {documentos.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink m-0 truncate">{doc.nombre}</p>
                        <p className="text-[11px] text-muted m-0 mt-0.5">
                          {doc.tipo?.toUpperCase() || "Archivo"} · {formatDate(doc.createdAt)}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => descargar(doc)}
                          className="px-3 py-1.5 text-[11px] font-semibold text-brand-deep bg-brand-deep/10 rounded-lg cursor-pointer hover:bg-brand-deep/20 transition-colors"
                        >
                          Descargar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteDoc(doc)}
                          className="px-3 py-1.5 text-[11px] font-semibold text-bad bg-bad/10 rounded-lg cursor-pointer hover:bg-bad/20 transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      <Modal
        open={deleteDoc != null}
        onClose={() => setDeleteDoc(null)}
        onConfirm={confirmDelete}
        title="Eliminar documento"
        confirmText="Eliminar"
        confirmDanger
      >
        <p className="m-0">¿Seguro que querés eliminar “{deleteDoc?.nombre}”?</p>
      </Modal>
    </div>
  );
}
