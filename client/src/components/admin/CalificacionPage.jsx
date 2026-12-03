import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { useAdmin } from "../../context/AdminContext";
import * as metricasService from "../../services/metricas";
import { agruparQuejasPorMotivo } from "../../utils/metricas";

const LIMITE = 10;

function truncar(texto, max = 160) {
  const valor = String(texto || "");
  return valor.length > max ? `${valor.slice(0, max)}…` : valor;
}

export default function CalificacionPage() {
  const addToast = useToast();
  const { isSuperUser } = useAdmin();
  const { tramites } = useTramites();
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", tramiteId: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportando, setExportando] = useState(false);
  // Solo la respuesta del último pedido actualiza la pantalla.
  const ultimoPedido = useRef(0);

  const nombresTramites = useMemo(() => {
    const mapa = new Map();
    for (const tramite of tramites) mapa.set(tramite.id, tramite.nombre);
    return mapa;
  }, [tramites]);

  const cargar = useCallback(async () => {
    const pedido = ++ultimoPedido.current;
    setLoading(true);
    try {
      const parametros = {
        ...filtros,
        tramiteId: filtros.tramiteId || undefined,
        page,
        limit: LIMITE,
      };
      const [respuesta, metricasEmpleado] = await Promise.all([
        listarCalificaciones(parametros),
        isSuperUser ? Promise.resolve(null) : metricasService.calificaciones(parametros),
      ]);
      if (pedido !== ultimoPedido.current) return;
      setData({ ...respuesta, metricasEmpleado });
      setError("");
    } catch (err) {
      if (pedido === ultimoPedido.current) setError(apiErrorMessage(err));
    } finally {
      if (pedido === ultimoPedido.current) setLoading(false);
    }
  }, [filtros, isSuperUser, page]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  function cambiarFiltro(clave, valor) {
    setFiltros((prev) => ({ ...prev, [clave]: valor }));
    setPage(1);
  }

  function limpiar() {
    setFiltros({ desde: "", hasta: "", tramiteId: "" });
    setPage(1);
  }

  // La tabla pagina de a 10: el CSV pide todas las páginas (el backend acepta hasta 50 por pedido).
  async function traerTodas() {
    const POR_PAGINA = 50;
    const base = { ...filtros, tramiteId: filtros.tramiteId || undefined, limit: POR_PAGINA };
    const items = [];
    for (let pagina = 1; ; pagina += 1) {
      const respuesta = await listarCalificaciones({ ...base, page: pagina });
      const lote = Array.isArray(respuesta?.items) ? respuesta.items : [];
      items.push(...lote);
      if (lote.length < POR_PAGINA || items.length >= (respuesta?.total ?? 0)) return items;
    }
  }

  async function exportar() {
    setExportando(true);
    let items;
    try {
      items = await traerTodas();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
      return;
    } finally {
      setExportando(false);
    }
    const filas = items.map((item) => {
      const tramiteId = item.tramite?.id ?? item.tramiteId;
      const tramiteNombre = item.tramite?.nombre || nombresTramites.get(tramiteId) || "Sin trámite";
      const fila = [
        formatDate(item.fecha),
        tramiteNombre,
        item.calificacion === 1 ? "Útil" : "No útil",
        item.motivoCalificacion || "",
      ];
      if (isSuperUser) fila.push(item.textoConsulta || "");
      return fila;
    });
    downloadCsv(
      "calificaciones.csv",
      isSuperUser
        ? ["Fecha", "Trámite", "Calificación", "Motivo", "Consulta"]
        : ["Fecha", "Trámite", "Calificación", "Motivo"],
      filas
    );
    addToast("Calificaciones exportadas.", "success");
  }

  const resumen = data?.resumen || {};
  const quejasPorTramite = data?.metricasEmpleado?.porTramite || [];
  const motivos = isSuperUser
    ? resumen.porMotivo || []
    : agruparQuejasPorMotivo(quejasPorTramite);
  const topicos = isSuperUser ? resumen.porTopico || [] : [];
  const totalQuejas = quejasPorTramite.reduce((total, tramite) => total + (tramite.noUtiles || 0), 0);
  const maxMotivo = Math.max(1, ...motivos.map((item) => item.cantidad || 0));
  const maxTopico = Math.max(1, ...topicos.map((item) => item.cantidad || 0));
  const totalPages = Math.max(Math.ceil((data?.total || 0) / LIMITE), 1);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Calificaciones"
        description={isSuperUser
          ? "Analizá cómo evalúan los ciudadanos las respuestas del asistente y detectá dónde hay que mejorar."
          : "Revisá las quejas recibidas en los trámites de tu sector."}
      >
        <button type="button" onClick={exportar} className="btn-ghost text-xs" disabled={!data?.items?.length || exportando}>
          {exportando ? "Exportando…" : "Exportar CSV"}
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
        {isSuperUser && <div className="min-w-48 flex-1">
          <label htmlFor="calif-tramite" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Trámite</label>
          <select id="calif-tramite" value={filtros.tramiteId} onChange={(e) => cambiarFiltro("tramiteId", e.target.value)} className="input-field text-sm">
            <option value="">Todos los trámites</option>
            {tramites.map((tramite) => (
              <option key={tramite.id} value={tramite.id}>{tramite.nombre}</option>
            ))}
          </select>
        </div>}
        <button type="button" onClick={limpiar} className="btn-ghost text-xs">Limpiar</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label={isSuperUser ? "Calificaciones" : "Quejas"} value={isSuperUser ? resumen.total || 0 : totalQuejas} tone="brand" />
        <StatCard label="Útiles" value={isSuperUser ? resumen.utiles || 0 : "n/a"} tone="ok" />
        <StatCard label="No útiles" value={isSuperUser ? resumen.noUtiles || 0 : totalQuejas} tone="bad" />
        <StatCard
          label="Satisfacción"
          value={isSuperUser ? resumen.satisfaccion ?? "—" : "n/a"}
          suffix="%"
          tone="info"
          hint={isSuperUser ? (resumen.satisfaccion == null ? "Sin calificaciones" : undefined) : "No disponible para empleados"}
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
        {isSuperUser ? (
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
        ) : (
          <PanelCard title="Quejas por trámite" description="Trámites con quejas, de mayor a menor cantidad.">
            {quejasPorTramite.length === 0 ? (
              <p className="text-xs text-muted m-0">No hay quejas en el período.</p>
            ) : (
              <div className="space-y-3">
                {quejasPorTramite.map((item) => (
                  <BarRow
                    key={item.tramiteId}
                    label={item.nombre}
                    value={item.noUtiles}
                    max={Math.max(1, ...quejasPorTramite.map((tramite) => tramite.noUtiles || 0))}
                  />
                ))}
              </div>
            )}
          </PanelCard>
        )}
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
                    {isSuperUser && <th className="px-5 py-3">Consulta</th>}
                    <th className="px-5 py-3">Calificación</th>
                    <th className="px-5 py-3">Motivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-mist/40 transition-colors align-top">
                      <td className="px-5 py-3.5 text-xs text-muted whitespace-nowrap">{formatDate(item.fecha)}</td>
                      <td className="px-5 py-3.5 text-xs text-ink">
                        {item.tramite?.nombre || nombresTramites.get(item.tramite?.id ?? item.tramiteId) || "—"}
                      </td>
                      {isSuperUser && (
                        <td className="px-5 py-3.5 text-xs text-muted max-w-xs" title={item.textoConsulta}>
                          {truncar(item.textoConsulta)}
                        </td>
                      )}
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
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
