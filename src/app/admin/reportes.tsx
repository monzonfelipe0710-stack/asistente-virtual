import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { DonutChart, type Segment } from "@/components/admin/donut-chart";
import { HBarRow } from "@/components/admin/h-bar-row";
import { RankRow } from "@/components/admin/rank-row";
import { Aparecer } from "@/components/ui/aparecer";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { useCuentas } from "@/hooks/use-cuentas";
import { PERIODOS, useMetricas } from "@/hooks/use-metricas";
import { useTramites } from "@/hooks/use-tramites";
import { rolesDePersonal } from "@/constants/permisos";
import type { AuthUser } from "@/types/auth";
import { esQuejasPorTramite } from "@/utils/metricas";
import type {
  ConsultaSinRespuestaApi,
  ConsultasPorTramiteApi,
  QuejasPorTramiteApi,
  ResumenDeConsultasApi,
  SatisfaccionApi,
} from "@/types/api";
import { formatDate } from "@/utils/date";
import { Screen } from "@/components/ui/screen";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { CountUp } from "@/components/ui/count-up";
import { Segmented } from "@/components/ui/segmented";
import { StatCard } from "@/components/ui/stat-card";
import { StatGrid } from "@/components/ui/stat-grid";

interface UsuariosDeUnRol {
  label: string;
  count: number;
}

function contarUsuariosActivos(cuentas: AuthUser[]) {
  let activos = 0;
  for (const cuenta of cuentas) {
    const estado = cuenta.status ?? "Activo";
    if (estado === "Activo") activos = activos + 1;
  }
  return activos;
}

function contarUsuariosPorRol(cuentas: AuthUser[]) {
  const usuariosPorRol: UsuariosDeUnRol[] = [];
  for (const rol of rolesDePersonal) {
    const usuariosDelRol = cuentas.filter((u) => u.role === rol);
    usuariosPorRol.push({ label: rol, count: usuariosDelRol.length });
  }
  return usuariosPorRol;
}

function calcularMaximoPorRol(usuariosPorRol: UsuariosDeUnRol[]) {
  let maximo = 1;
  for (const rol of usuariosPorRol) {
    if (rol.count > maximo) maximo = rol.count;
  }
  return maximo;
}

function calcularPorcentajeActivos(activos: number, totalCuentas: number) {
  if (totalCuentas === 0) return 0;
  return Math.round((activos / totalCuentas) * 100);
}

function textoDeSatisfaccion(satisfaccion: SatisfaccionApi | QuejasPorTramiteApi | null) {
  if (!satisfaccion || esQuejasPorTramite(satisfaccion)) return "respuestas útiles";
  if (satisfaccion.total === 0) return "sin calificaciones";
  return `${satisfaccion.utiles} útiles de ${satisfaccion.total}`;
}

function valorDeSatisfaccion(satisfaccion: SatisfaccionApi | QuejasPorTramiteApi | null) {
  if (!satisfaccion || esQuejasPorTramite(satisfaccion) || satisfaccion.satisfaccion === null) return null;
  return satisfaccion.satisfaccion;
}

// Las cifras del chat salen de /metricas/resumen y /metricas/calificaciones, en el período elegido.
// Sin respuesta y aclaraciones no tienen trámite: el server no las atribuye a un sector y al
// Empleado se las manda en null. Tampoco le manda la satisfacción. Esas tres tarjetas solo las ve
// Administración.
function TarjetasResumen({
  resumen,
  satisfaccion,
  veSinRespuesta,
  cargando,
  cantidadTramites,
  tramitesAceptados,
}: {
  resumen: ResumenDeConsultasApi | null;
  satisfaccion: SatisfaccionApi | QuejasPorTramiteApi | null;
  veSinRespuesta: boolean;
  cargando: boolean;
  cantidadTramites: number;
  tramitesAceptados: number;
}) {
  const datos = cargando ? null : resumen;
  return (
    <StatGrid>
      <StatCard
        label="Consultas respondidas"
        value={datos ? datos.respuestas.encontradas : null}
        hint="encontraron un trámite"
        icon="eye"
        tone="info"
      />
      {veSinRespuesta && (
        <StatCard
          label="Sin respuesta"
          value={datos ? datos.respuestas.sinRespuesta : null}
          hint="no encontraron trámite"
          icon="bulb"
          tone="brand"
        />
      )}
      {veSinRespuesta && (
        <StatCard
          label="Aclaraciones"
          value={datos ? datos.aclaraciones : null}
          hint="el chat pidió precisar"
          icon="chat"
          tone="muted"
        />
      )}
      {veSinRespuesta && (
        <StatCard
          label="Satisfacción"
          value={cargando ? null : valorDeSatisfaccion(satisfaccion)}
          sufijo="%"
          hint={textoDeSatisfaccion(satisfaccion)}
          icon="checkDouble"
          tone="ok"
        />
      )}
      <StatCard
        label="Trámites"
        value={cantidadTramites}
        hint="en el sistema"
        icon="files"
        tone="warn"
      />
      <StatCard
        label="Publicados"
        value={tramitesAceptados}
        hint="visibles al público"
        icon="download"
        tone="ok"
      />
    </StatGrid>
  );
}

function BloqueRevisionDeTramites({ segments }: { segments: Segment[] }) {
  const C = useColors();
  return (
    <View style={styles.block}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>Revisión de trámites</Text>
      <Text style={[styles.cardSub, { color: C.ink2 }]}>
        Trámites aceptados y rechazados por el Administrador
      </Text>
      <View style={{ marginTop: Spacing[4] }}>
        <DonutChart segments={segments} />
      </View>
    </View>
  );
}

function BloqueUsuariosPorRol({
  usuariosPorRol,
  maximo,
}: {
  usuariosPorRol: UsuariosDeUnRol[];
  maximo: number;
}) {
  const C = useColors();
  return (
    <View style={[styles.block, styles.blockNext, { gap: Spacing[3] }]}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>Usuarios por rol</Text>
      {usuariosPorRol.map((r, i) => (
        <HBarRow
          key={r.label}
          label={r.label}
          value={r.count}
          max={maximo}
          color={C.accent}
          indice={i}
        />
      ))}
    </View>
  );
}

function BloqueDistribucionDeUsuarios({
  activos,
  inactivos,
  porcentajeActivos,
}: {
  activos: number;
  inactivos: number;
  porcentajeActivos: number;
}) {
  const C = useColors();
  return (
    <View style={[styles.block, styles.blockNext]}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>
        Distribución de usuarios
      </Text>
      <View style={[styles.splitBar, { backgroundColor: C.surface }]}>
        <View style={{ width: `${porcentajeActivos}%`, backgroundColor: C.accent }} />
        <View style={{ width: `${100 - porcentajeActivos}%`, backgroundColor: C.border }} />
      </View>
      <View style={styles.splitLegend}>
        <View style={styles.splitCell}>
          <View style={[styles.legendDot, { backgroundColor: C.accent }]} />
          <View>
            <CountUp
              value={activos}
              style={[styles.splitValue, { color: C.ink }]}
            />
            <Text style={[styles.splitLabel, { color: C.ink2 }]}>
              Activos · {porcentajeActivos}%
            </Text>
          </View>
        </View>
        <View style={styles.splitCell}>
          <View style={[styles.legendDot, { backgroundColor: C.border }]} />
          <View>
            <CountUp
              value={inactivos}
              style={[styles.splitValue, { color: C.ink }]}
            />
            <Text style={[styles.splitLabel, { color: C.ink2 }]}>
              Suspendidos · {100 - porcentajeActivos}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function BloquePreguntasFrecuentes({ topTramites }: { topTramites: ConsultasPorTramiteApi[] }) {
  const C = useColors();
  return (
    <View style={[styles.block, { gap: Spacing[2] }]}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>
        Preguntas más frecuentes
      </Text>
      {topTramites.map((t, i) => (
        <RankRow
          key={t.tramiteId}
          index={i}
          title={t.nombre ?? `Trámite #${t.tramiteId}`}
          subtitle={`${t.sector?.nombre ?? "Sin sector"} · ${t.cantidad} consultas`}
          value={t.cantidad}
        />
      ))}
      {topTramites.length === 0 && (
        <Text style={[Type.meta, { color: C.ink2 }]}>Todavía no hay consultas respondidas.</Text>
      )}
    </View>
  );
}

function BloqueConsultasSinRespuesta({ sinRespuesta }: { sinRespuesta: ConsultaSinRespuestaApi[] }) {
  const C = useColors();
  return (
    <View style={[styles.block, styles.blockNext, { gap: Spacing[2] }]}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>
        Consultas sin respuesta
      </Text>
      {sinRespuesta.length > 0 && (
        <View style={[styles.consultasSin, { backgroundColor: C.surface, borderColor: C.border }]}>
          {sinRespuesta.slice(0, 10).map((c, i) => (
            <Aparecer
              key={c.id}
              indice={i}
              style={[styles.consultaSin, i > 0 ? { borderTopWidth: 1, borderTopColor: C.border } : null]}
            >
              <View style={[styles.consultaSinIcono, { backgroundColor: C.surface2 }]}>
                <Icon name="chat" size={18} color={C.ink2} />
              </View>
              <View style={styles.consultaSinTexto}>
                <Text style={[Type.body, { color: C.ink }]} numberOfLines={3}>
                  {c.textoConsulta}
                </Text>
                <Text style={[Type.meta, { color: C.ink3 }]}>{formatDate(c.fecha)}</Text>
              </View>
            </Aparecer>
          ))}
        </View>
      )}
      {sinRespuesta.length === 0 && (
        <Text style={[Type.meta, { color: C.ink2 }]}>No hay consultas sin respuesta.</Text>
      )}
    </View>
  );
}

export default function Reportes() {
  const C = useColors();
  const { cuentas } = useCuentas();
  const { tramites } = useTramites();
  const {
    porTramite,
    sinRespuesta,
    resumen,
    satisfaccion,
    veSinRespuesta,
    periodo,
    cambiarPeriodo,
    cargando: cargandoMetricas,
    error: errorMetricas,
  } = useMetricas();

  const stats = useMemo(() => {
    const activeUsers = contarUsuariosActivos(cuentas);

    return {
      activeUsers,
      inactiveUsers: cuentas.length - activeUsers,
      usersByRole: contarUsuariosPorRol(cuentas),
      topTramites: porTramite.slice(0, 5),
    };
  }, [cuentas, porTramite]);

  const tramitesAceptados = tramites.filter((t) => t.publicado).length;
  const tramiteSegments: Segment[] = [
    { label: "Aceptados", value: tramitesAceptados, color: C.accent },
    { label: "Rechazados", value: tramites.length - tramitesAceptados, color: C.bad },
  ];

  const maxRole = calcularMaximoPorRol(stats.usersByRole);
  const activePct = calcularPorcentajeActivos(stats.activeUsers, cuentas.length);

  return (
    <Screen>
      <PageHeader
        title="Reportes"
        description="Métricas del sistema y del contenido."
      />

      <View style={styles.periodo}>
        <Segmented value={periodo} options={PERIODOS} onChange={cambiarPeriodo} />
      </View>

      {errorMetricas !== "" && (
        <Text style={[Type.meta, { color: C.danger, marginBottom: Spacing[3] }]}>{errorMetricas}</Text>
      )}

      <TarjetasResumen
        resumen={resumen}
        satisfaccion={satisfaccion}
        veSinRespuesta={veSinRespuesta}
        cargando={cargandoMetricas}
        cantidadTramites={tramites.length}
        tramitesAceptados={tramitesAceptados}
      />

      <SectionTitle>Gráficos</SectionTitle>

      <BloqueRevisionDeTramites segments={tramiteSegments} />

      {/* Las cuentas solo las puede listar Administración. */}
      {veSinRespuesta && <BloqueUsuariosPorRol usuariosPorRol={stats.usersByRole} maximo={maxRole} />}

      {veSinRespuesta && (
        <BloqueDistribucionDeUsuarios
          activos={stats.activeUsers}
          inactivos={stats.inactiveUsers}
          porcentajeActivos={activePct}
        />
      )}

      <SectionTitle>Lo más solicitado</SectionTitle>

      <BloquePreguntasFrecuentes topTramites={stats.topTramites} />

      {/* No tienen trámite, así que no son de ningún sector: solo las ve Administración. */}
      {veSinRespuesta && <BloqueConsultasSinRespuesta sinRespuesta={sinRespuesta} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  periodo: {
    marginBottom: Spacing[4],
  },
  block: {
    paddingVertical: Spacing[2],
  },
  blockNext: {
    marginTop: Spacing[3],
  },
  consultasSin: {
    borderWidth: 1,
    borderRadius: Radius["2xl"],
    paddingHorizontal: Spacing[4],
    marginTop: Spacing[2],
  },
  consultaSin: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing[3],
    paddingVertical: Spacing[3],
  },
  consultaSinIcono: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  consultaSinTexto: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  splitBar: {
    flexDirection: "row",
    height: 20,
    borderRadius: Radius.full,
    overflow: "hidden",
    marginTop: Spacing[4],
  },
  splitLegend: {
    flexDirection: "row",
    gap: Spacing[3],
    marginTop: Spacing[4],
  },
  splitCell: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
  },
  splitValue: {
    fontSize: 17,
    fontWeight: Weight.semibold,
  },
  splitLabel: {
    ...Type.meta,
    marginTop: 2,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  cardSub: {
    ...Type.meta,
    marginTop: 2,
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
