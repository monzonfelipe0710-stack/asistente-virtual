import { useCallback, useEffect, useMemo, useState } from "react";
import { listarCalificaciones } from "../../services/consultas";
import { useTramites } from "../../hooks/useTramites";
import { useToast } from "../common/Toast";
import Pagination from "../common/Pagination";
import { TableSkeleton } from "./Skeleton";
import {
  Badge,
  BarRow,
  EmptyState,
  PageHeader,
  PanelCard,
  StatCard,
} from "./ui";
import { formatDate } from "../../utils/date";
import { downloadCsv } from "../../lib/adminCsv";
import { apiErrorMessage } from "../../lib/api";

const LIMITE = 10;

function truncar(texto, max = 160) {
  const valor = String(texto || "");
  return valor.length > max ? `${valor.slice(0, max)}…` : valor;
}

export default function CalificacionPage() {
  const addToast = useToast();
  const { tramites } = useTramites();
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", tramiteId: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const nombresTramites = useMemo(() => {
    const mapa = new Map();
    for (const tramite of tramites) mapa.set(tramite.id, tramite.nombre);
    return mapa;
  }, [tramites]);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await listarCalificaciones({
        ...filtros,
        tramiteId: filtros.tramiteId || undefined,
        page,
        limit: LIMITE,
      });
      setData(respuesta);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filtros, page]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  function cambiarFiltro(clave, valor) {
    setLoading(true);
    setFiltros((prev) => ({ ...prev, [clave]: valor }));
    setPage(1);
  }

  function limpiar() {
    setLoading(true);
    setFiltros({ desde: "", hasta: "", tramiteId: "" });
    setPage(1);
  }

  function exportar() {
    const items = data?.items || [];
    downloadCsv(
      "calificaciones.csv",
      ["Fecha", "Trámite", "Calificación", "Motivo", "Consulta"],
      items.map((item) => [
        formatDate(item.fecha),
        nombresTramites.get(item.tramiteId) || "Sin trámite",
        item.calificacion === 1 ? "Útil" : "No útil",
        item.motivoCalificacion || "",
        item.textoConsulta || "",
      ])
    );
    addToast("Calificaciones exportadas.", "success");
  }

  const resumen = data?.resumen || {};
  const motivos = resumen.porMotivo || [];
  const topicos = resumen.porTopico || [];
  const maxMotivo = Math.max(1, ...motivos.map((item) => item.cantidad || 0));
  const maxTopico = Math.max(1, ...topicos.map((item) => item.cantidad || 0));
  const totalPages = Math.max(Math.ceil((data?.total || 0) / LIMITE), 1);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Calificaciones"
        description="Analizá cómo evalúan los ciudadanos las respuestas del asistente y detectá dónde hay que mejorar."
      >
        <button type="button" onClick={exportar} className="btn-ghost text-xs" disabled={!data?.items?.length}>
          Exportar CSV
        </button>
      </PageHeader>

      <div className="card card-border p-4 mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="calif-desde" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Desde</label>
          <input id="calif-desde" type="date" value={filtros.desde} onChange={(e) => cambiarFiltro("desde", e.target.value)} className="input-field text-sm" />
        </div>
        <div>
          <label htmlFor="calif-hasta" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Hasta</label>
          <input id="calif-hasta" type="date" value={filtros.hasta} onChange={(e) => cambiarFiltro("hasta", e.target.value)} className="input-field text-sm" />
        </div>
        <div className="min-w-48 flex-1">
          <label htmlFor="calif-tramite" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Trámite</label>
          <select id="calif-tramite" value={filtros.tramiteId} onChange={(e) => cambiarFiltro("tramiteId", e.target.value)} className="input-field text-sm">
            <option value="">Todos los trámites</option>
            {tramites.map((tramite) => (
              <option key={tramite.id} value={tramite.id}>{tramite.nombre}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={limpiar} className="btn-ghost text-xs">Limpiar</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Calificaciones" value={resumen.total || 0} tone="brand" />
        <StatCard label="Útiles" value={resumen.utiles || 0} tone="ok" />
        <StatCard label="No útiles" value={resumen.noUtiles || 0} tone="bad" />
        <StatCard
          label="Satisfacción"
          value={resumen.satisfaccion ?? 0}
          tone="info"
          hint={resumen.satisfaccion != null ? `${resumen.satisfaccion} %` : "Sin datos"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <PanelCard title="Motivos de las respuestas no útiles" description="Los argumentos más repetidos al calificar en contra.">
          {motivos.length === 0 ? (
            <p className="text-xs text-muted m-0">No hay motivos registrados en el período.</p>
          ) : (
            <div className="space-y-3">
              {motivos.slice(0, 6).map((item) => (
                <BarRow key={item.motivo} label={item.motivo} value={item.cantidad} max={maxMotivo} />
              ))}
            </div>
          )}
        </PanelCard>
        <PanelCard title="Temas detectados" description="Clasificación automática de las consultas calificadas.">
          {topicos.length === 0 ? (
            <p className="text-xs text-muted m-0">No hay temas registrados en el período.</p>
          ) : (
            <div className="space-y-3">
              {topicos.slice(0, 6).map((item) => (
                <BarRow key={item.topico} label={item.topico} value={item.cantidad} max={maxTopico} />
              ))}
            </div>
          )}
        </PanelCard>
      </div>

      <div className="card card-border overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : error ? (
          <div className="px-5 py-4 text-sm text-bad">{error}</div>
        ) : !data?.items?.length ? (
          <EmptyState title="Sin calificaciones" description="Todavía no hay opiniones con estos filtros." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-mist/60 text-[10px] font-bold uppercase tracking-widest text-muted">
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-5 py-3">Trámite</th>
                    <th className="px-5 py-3">Consulta</th>
                    <th className="px-5 py-3">Calificación</th>
                    <th className="px-5 py-3">Motivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-mist/40 transition-colors align-top">
                      <td className="px-5 py-3.5 text-xs text-muted whitespace-nowrap">{formatDate(item.fecha)}</td>
                      <td className="px-5 py-3.5 text-xs text-ink">{nombresTramites.get(item.tramiteId) || "—"}</td>
                      <td className="px-5 py-3.5 text-xs text-muted max-w-xs" title={item.textoConsulta}>
                        {truncar(item.textoConsulta)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={item.calificacion === 1 ? "bg-ok/10 text-ok" : "bg-bad/10 text-bad"}>
                          {item.calificacion === 1 ? "Útil" : "No útil"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">{item.motivoCalificacion || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nuevaPagina) => {
                setLoading(true);
                setPage(nuevaPagina);
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
