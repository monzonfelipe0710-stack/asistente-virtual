import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAdmin } from "../../context/AdminContext";
import { roleLabel } from "../../lib/roles";
import { useMetricas } from "../../hooks/useMetricas";
import { useTramites } from "../../hooks/useTramites";
import { useCuentas } from "../../hooks/useCuentas";
import { agruparQuejasPorMotivo } from "../../utils/metricas";
import { StatsSkeleton } from "./Skeleton";
import {
  Badge,
  BarRow,
  EmptyState,
  PageHeader,
  PanelCard,
  StatCard,
} from "./ui";

const COLORES = ["#2F6BFF", "#18bc42", "#efc21e", "#d82f2f", "#6157bd", "#7E8BA7"];

function Donut({ datos, total }) {
  if (!total || datos.length === 0) {
    return (
      <div className="grid place-items-center">
        <div className="w-32 h-32 rounded-full bg-mist grid place-items-center">
          <div className="w-20 h-20 rounded-full bg-paper" />
        </div>
        <p className="text-[11px] text-muted m-0 mt-3">Sin motivos registrados</p>
      </div>
    );
  }

  let acumulado = 0;
  const segmentos = datos.map((item, index) => {
    const inicio = acumulado;
    acumulado += (item.cantidad / total) * 100;
    return `${COLORES[index % COLORES.length]} ${inicio}% ${acumulado}%`;
  });

  return (
    <div className="grid place-items-center">
      <div
        className="w-32 h-32 rounded-full grid place-items-center"
        style={{ background: `conic-gradient(${segmentos.join(", ")})` }}
        role="img"
        aria-label="Distribución de motivos de calificaciones negativas"
      >
        <div className="w-20 h-20 rounded-full bg-paper grid place-items-center">
          <span className="text-xl font-bold text-ink leading-none">{total}</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-3">
        {datos.map((item, index) => (
          <span key={item.motivo} className="inline-flex items-center gap-1.5 text-[10px] text-muted">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORES[index % COLORES.length] }} />
            {item.motivo}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { can, isSuperUser } = useAdmin();
  const { metricas, loading: cargandoMetricas, error: errorMetricas } = useMetricas();
  const { tramites, loading: cargandoTramites } = useTramites({ soloMisSectores: !isSuperUser });
  const { cuentas } = useCuentas(isSuperUser);

  const respuestas = metricas.resumen?.respuestas || {};
  const aclaraciones = metricas.resumen?.aclaraciones;
  const satisfaccion = metricas.calificaciones?.satisfaccion;
  const quejasPorTramite = metricas.calificaciones?.porTramite || [];
  const motivos = isSuperUser
    ? metricas.calificaciones?.porMotivo || []
    : agruparQuejasPorMotivo(quejasPorTramite);
  const totalMotivos = isSuperUser
    ? metricas.calificaciones?.noUtiles || 0
    : quejasPorTramite.reduce((total, tramite) => total + (tramite.noUtiles || 0), 0);
  const porTramite = metricas.porTramite || [];
  const rankingQuejas = [...quejasPorTramite].sort((a, b) => b.noUtiles - a.noUtiles);
  const ranking = useMemo(
    () =>
      [...(metricas.calificaciones?.porTramite || [])]
        .filter((item) => item.satisfaccion != null)
        .sort((a, b) => b.satisfaccion - a.satisfaccion)
        .slice(0, 5),
    [metricas.calificaciones]
  );
  const maxQuejas = Math.max(1, ...rankingQuejas.map((item) => item.noUtiles || 0));
  const maxConsultas = Math.max(1, ...porTramite.map((item) => item.cantidad || 0));

  const accesos = [
    can("solicitudes") && {
      to: "/admin/solicitudes",
      label: "Revisar solicitudes",
      desc: "Publicá los trámites propuestos.",
      count: tramites.filter((item) => !item.publicado).length,
    },
    can("tramites") && {
      to: "/admin/tramites",
      label: "Gestionar trámites",
      desc: "Editá requisitos y documentos.",
      count: tramites.length,
    },
    can("calificaciones") && {
      to: "/admin/calificaciones",
      label: "Ver calificaciones",
      desc: "Analizá las respuestas del asistente.",
      // El total (útiles + no útiles) solo le llega al superusuario.
      count: isSuperUser ? metricas.calificaciones?.total || 0 : null,
    },
    can("reportes") && {
      to: "/admin/reportes",
      label: "Abrir reportes",
      desc: "Exportá métricas y consultas.",
      count: null,
    },
  ].filter(Boolean);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Resumen"
        description="Una vista rápida de la actividad del asistente y del trabajo pendiente en el panel."
      >
        <Badge tone="bg-brand-deep/10 text-brand-deep">
          {roleLabel(isSuperUser ? "SUPERUSUARIO" : "ADMINISTRADOR")}
        </Badge>
      </PageHeader>

      {cargandoMetricas || cargandoTramites ? (
        <StatsSkeleton />
      ) : errorMetricas ? (
        <div className="rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad">{errorMetricas}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <StatCard
              label={isSuperUser ? "Usuarios registrados" : "Trámites a cargo"}
              value={isSuperUser ? cuentas.length : tramites.length}
              tone="brand"
            />
            <StatCard label="Respuestas" value={respuestas.total || 0} tone="info" />
            <StatCard
              label="Sin respuesta"
              value={respuestas.sinRespuesta ?? (isSuperUser ? 0 : "n/a")}
              tone="warn"
              hint={respuestas.sinRespuesta == null && !isSuperUser ? "Disponible para el administrador" : undefined}
            />
            <StatCard
              label="Aclaraciones"
              value={aclaraciones ?? (isSuperUser ? 0 : "n/a")}
              tone="muted"
              hint={aclaraciones == null && !isSuperUser ? "Disponible para el administrador" : undefined}
            />
            <StatCard
              label="Satisfacción"
              value={isSuperUser ? satisfaccion ?? "—" : "n/a"}
              suffix="%"
              tone="ok"
              hint={isSuperUser ? (satisfaccion == null ? "Sin calificaciones" : undefined) : "No disponible para empleados"}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
            <PanelCard title="Por qué no sirvieron las respuestas" description="Motivos más frecuentes en las calificaciones negativas.">
              <Donut datos={motivos.slice(0, 6)} total={totalMotivos} />
            </PanelCard>

            <PanelCard title="Trámites más consultados" description="Volumen de preguntas vinculadas a cada trámite.">
              {porTramite.length === 0 ? (
                <EmptyState title="Sin consultas" description="Todavía no hay consultas con trámite." />
              ) : (
                <div className="space-y-3.5">
                  {porTramite.slice(0, 6).map((fila) => (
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

            {isSuperUser ? (
              <PanelCard title="Mejor valorados" description="Trámites con mayor porcentaje de respuestas útiles.">
                {ranking.length === 0 ? (
                  <EmptyState title="Sin calificaciones" description="Todavía no hay datos suficientes." />
                ) : (
                  <ol className="m-0 p-0 list-none space-y-2.5">
                    {ranking.map((fila, index) => (
                      <li key={fila.tramiteId} className="flex items-center gap-3">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/10 text-brand-deep text-xs font-bold shrink-0">
                          {index + 1}
                        </span>
                        <span className="flex-1 min-w-0 text-xs text-ink truncate">
                          {fila.nombre || "Sin nombre"}
                        </span>
                        <Badge tone="bg-ok/10 text-ok">{fila.satisfaccion} %</Badge>
                      </li>
                    ))}
                  </ol>
                )}
              </PanelCard>
            ) : (
              <PanelCard title="Quejas por trámite" description="Respuestas no útiles en los trámites de tu sector.">
                {rankingQuejas.length === 0 ? (
                  <EmptyState title="Sin quejas" description="No hay quejas en el período consultado." />
                ) : (
                  <div className="space-y-3.5">
                    {rankingQuejas.slice(0, 6).map((fila) => (
                      <BarRow
                        key={fila.tramiteId}
                        label={fila.nombre || "Sin nombre"}
                        value={fila.noUtiles}
                        max={maxQuejas}
                      />
                    ))}
                  </div>
                )}
              </PanelCard>
            )}
          </div>

          <PanelCard title="Accesos rápidos" description="Las herramientas que tu rol puede usar en el panel.">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {accesos.map((acceso) => (
                <Link
                  key={acceso.to}
                  to={acceso.to}
                  className="group rounded-xl border border-line bg-soft/30 p-4 no-underline transition-colors hover:border-brand hover:bg-brand/5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-ink m-0">{acceso.label}</p>
                    {acceso.count != null && (
                      <span className="text-[10px] font-semibold text-brand-deep bg-brand/10 px-2 py-0.5 rounded-full">
                        {acceso.count}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted m-0 mt-1.5">{acceso.desc}</p>
                  <span className="inline-block text-[11px] font-semibold text-brand-deep mt-3 group-hover:translate-x-0.5 transition-transform">
                    Abrir →
                  </span>
                </Link>
              ))}
            </div>
          </PanelCard>
        </>
      )}
    </div>
  );
}
