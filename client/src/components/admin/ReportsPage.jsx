import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as metricasService from "../../services/metricas";
import { useTramites } from "../../hooks/useTramites";
import { useToast } from "../common/Toast";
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
import { agruparQuejasPorMotivo } from "../../utils/metricas";

function truncar(texto, max = 140) {
  const valor = String(texto || "");
  return valor.length > max ? `${valor.slice(0, max)}…` : valor;
}

export default function ReportsPage() {
  const addToast = useToast();
  const { isSuperUser } = useAdmin();
  const { tramites } = useTramites();
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", tramiteId: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Solo la respuesta del último pedido actualiza la pantalla.
  const ultimoPedido = useRef(0);

  const nombresTramites = useMemo(() => {
    const mapa = new Map();
    for (const tramite of tramites) mapa.set(tramite.id, tramite.nombre);
    return mapa;
  }, [tramites]);

  const normalize = useCallback(
    () => ({ ...filtros, tramiteId: filtros.tramiteId || undefined }),
    [filtros]
  );

  const cargar = useCallback(async () => {
    const parametros = normalize();
    const pedido = ++ultimoPedido.current;
    try {
      const [resumen, sinRespuesta, porTramite, calificaciones] = await Promise.all([
        metricasService.resumen(parametros),
        metricasService.sinRespuesta(parametros),
        metricasService.porTramite(parametros),
        metricasService.calificaciones(parametros),
      ]);
      if (pedido !== ultimoPedido.current) return;
      setData({ resumen, sinRespuesta, porTramite, calificaciones });
      setError("");
    } catch (err) {
      if (pedido === ultimoPedido.current) setError(apiErrorMessage(err));
    } finally {
      if (pedido === ultimoPedido.current) setLoading(false);
    }
  }, [normalize]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  function cambiarFiltro(clave, valor) {
    setLoading(true);
    setFiltros((prev) => ({ ...prev, [clave]: valor }));
  }

  function limpiar() {
    setLoading(true);
    setFiltros({ desde: "", hasta: "", tramiteId: "" });
  }

  function exportar() {
    const filas = porTramite;
    downloadCsv(
      "reporte-consultas.csv",
      ["Trámite", "Sector", "Consultas", "Satisfacción"],
      filas.map((fila) => [
        fila.nombre || nombresTramites.get(fila.tramiteId) || "Sin trámite",
        fila.sector?.nombre || "",
        fila.cantidad,
        fila.satisfaccion != null ? `${fila.satisfaccion} %` : "",
      ])
    );
    addToast("Reporte exportado.", "success");
  }

  const respuestas = data?.resumen?.respuestas || {};
  const aclaraciones = data?.resumen?.aclaraciones;
  // /metricas/por-tramite no trae la satisfacción: sale de las calificaciones por trámite (solo SU).
  const satisfaccionPorTramite = new Map(
    (data?.calificaciones?.porTramite || [])
      .filter((fila) => fila.tramiteId != null && fila.satisfaccion != null)
      .map((fila) => [fila.tramiteId, fila.satisfaccion])
  );
  const porTramite = (data?.porTramite || []).map((fila) => ({
    ...fila,
    satisfaccion: satisfaccionPorTramite.get(fila.tramiteId) ?? null,
  }));
  const sinRespuesta = Array.isArray(data?.sinRespuesta) ? data.sinRespuesta : [];
  const quejasPorTramite = data?.calificaciones?.porTramite || [];
  const motivos = isSuperUser
    ? data?.calificaciones?.porMotivo || []
    : agruparQuejasPorMotivo(quejasPorTramite);
  const maxConsultas = Math.max(1, ...porTramite.map((item) => item.cantidad || 0));
  const maxMotivo = Math.max(1, ...motivos.map((item) => item.cantidad || 0));
  const satisfaccion = data?.calificaciones?.satisfaccion;
  // Con un trámite elegido, el resumen del servidor no se filtra: las respuestas salen de por-tramite,
  // y las sin respuesta y las aclaraciones no tienen trámite.
  const porUnTramite = isSuperUser && Boolean(filtros.tramiteId);
  const respuestasDelTramite = porTramite.reduce((total, fila) => total + (fila.cantidad || 0), 0);
  const SIN_TRAMITE = "No se asocian a un trámite";
  const SOLO_ADMIN = "Disponible para el administrador";

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Reportes"
        description="Consultá el volumen de preguntas, las respuestas que faltaron y la satisfacción por trámite."
      >
        <button type="button" onClick={exportar} className="btn-primary text-xs" disabled={!porTramite.length}>
          Exportar CSV
        </button>
      </PageHeader>

      <div className="card card-border p-4 mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="reportes-desde" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Desde</label>
          <input id="reportes-desde" type="date" value={filtros.desde} onChange={(e) => cambiarFiltro("desde", e.target.value)} className="input-field text-sm" />
        </div>
        <div>
          <label htmlFor="reportes-hasta" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Hasta</label>
          <input id="reportes-hasta" type="date" value={filtros.hasta} onChange={(e) => cambiarFiltro("hasta", e.target.value)} className="input-field text-sm" />
        </div>
        {isSuperUser && (
          <div className="min-w-48 flex-1">
            <label htmlFor="reportes-tramite" className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1 block">Trámite</label>
            <select id="reportes-tramite" value={filtros.tramiteId} onChange={(e) => cambiarFiltro("tramiteId", e.target.value)} className="input-field text-sm">
              <option value="">Todos los trámites</option>
              {tramites.map((tramite) => (
                <option key={tramite.id} value={tramite.id}>{tramite.nombre}</option>
              ))}
            </select>
          </div>
        )}
        <button type="button" onClick={limpiar} className="btn-ghost text-xs">Limpiar</button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <div className="rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad">{error}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <StatCard label="Respuestas" value={porUnTramite ? respuestasDelTramite : respuestas.total || 0} tone="brand" />
            <StatCard label="Con trámite encontrado" value={porUnTramite ? respuestasDelTramite : respuestas.encontradas || 0} tone="ok" />
            <StatCard
              label="Sin respuesta"
              value={porUnTramite ? "n/a" : respuestas.sinRespuesta ?? (isSuperUser ? 0 : "n/a")}
              tone="warn"
              hint={porUnTramite ? SIN_TRAMITE : respuestas.sinRespuesta == null && !isSuperUser ? SOLO_ADMIN : undefined}
            />
            <StatCard
              label="Aclaraciones"
              value={porUnTramite ? "n/a" : aclaraciones ?? (isSuperUser ? 0 : "n/a")}
              tone="muted"
              hint={porUnTramite ? SIN_TRAMITE : aclaraciones == null && !isSuperUser ? SOLO_ADMIN : undefined}
            />
            <StatCard
              label="Satisfacción"
              value={isSuperUser ? satisfaccion ?? "—" : "n/a"}
              suffix="%"
              tone="info"
              hint={isSuperUser ? (satisfaccion == null ? "Sin calificaciones" : undefined) : "No disponible para empleados"}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <PanelCard title="Consultas por trámite" description="Trámites más consultados en el período seleccionado.">
              {porTramite.length === 0 ? (
                <p className="text-xs text-muted m-0">No hay consultas con trámite en este período.</p>
              ) : (
                <div className="space-y-3">
                  {porTramite.slice(0, 8).map((fila) => (
                    <BarRow
                      key={fila.tramiteId}
                      label={fila.nombre || "Sin nombre"}
                      value={fila.cantidad}
                      max={maxConsultas}
                    />
                  ))}
                </div>
              )}
            </PanelCard>

            <PanelCard title="Motivos de calificación negativa" description="Qué explican los ciudadanos cuando una respuesta no les sirvió.">
              {motivos.length === 0 ? (
                <p className="text-xs text-muted m-0">No hay motivos registrados.</p>
              ) : (
                <div className="space-y-3">
                  {motivos.slice(0, 6).map((fila) => (
                    <BarRow key={fila.motivo} label={fila.motivo} value={fila.cantidad} max={maxMotivo} />
                  ))}
                </div>
              )}
            </PanelCard>
          </div>

          <PanelCard title="Detalle por trámite" description="Volumen de consultas y porcentaje de respuestas útiles." className="mb-6">
            {porTramite.length === 0 ? (
              <EmptyState title="Sin datos" description="No hay trámites con consultas en este período." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[520px]">
                  <thead>
                    <tr className="bg-mist/60 text-[10px] font-bold uppercase tracking-widest text-muted">
                      <th className="px-4 py-3">Trámite</th>
                      <th className="px-4 py-3">Sector</th>
                      <th className="px-4 py-3">Consultas</th>
                      <th className="px-4 py-3">Satisfacción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {porTramite.map((fila) => (
                      <tr key={fila.tramiteId} className="hover:bg-mist/40 transition-colors">
                        <td className="px-4 py-3 text-xs font-medium text-ink">{fila.nombre || "Sin nombre"}</td>
                        <td className="px-4 py-3 text-xs text-muted">{fila.sector?.nombre || "—"}</td>
                        <td className="px-4 py-3 text-xs text-muted">{fila.cantidad}</td>
                        <td className="px-4 py-3">
                          <Badge tone={!isSuperUser || fila.satisfaccion == null ? "bg-mist text-muted" : fila.satisfaccion >= 70 ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}>
                            {isSuperUser ? (fila.satisfaccion != null ? `${fila.satisfaccion} %` : "Sin datos") : "n/a"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </PanelCard>

          <PanelCard title="Consultas sin respuesta" description="Preguntas que el asistente no pudo vincular con un trámite.">
            {!isSuperUser ? (
              <p className="text-xs text-muted m-0">Disponible para el administrador.</p>
            ) : porUnTramite ? (
              <p className="text-xs text-muted m-0">Las consultas sin respuesta no se asocian a un trámite: quitá el filtro de trámite para verlas.</p>
            ) : sinRespuesta.length === 0 ? (
              <EmptyState title="Todo respondido" description="No hay consultas sin respuesta en este período." />
            ) : (
              <ul className="m-0 p-0 list-none divide-y divide-line">
                {sinRespuesta.slice(0, 20).map((consulta) => (
                  <li key={consulta.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-ink m-0">{truncar(consulta.textoConsulta)}</p>
                      <p className="text-[10px] text-faint m-0 mt-1">
                        {consulta.tramiteId
                          ? nombresTramites.get(consulta.tramiteId) || `Trámite #${consulta.tramiteId}`
                          : "Sin trámite asociado"}
                      </p>
                    </div>
                    <time className="text-[10px] text-muted shrink-0" dateTime={consulta.fecha}>
                      {formatDate(consulta.fecha)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </PanelCard>
        </>
      )}
    </div>
  );
}
