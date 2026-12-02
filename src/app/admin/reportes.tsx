import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { DonutChart, type Segment } from "@/funcionalidades/admin/componentes/DonutChart";
import { HBarRow } from "@/funcionalidades/admin/componentes/HBarRow";
import { RankRow } from "@/funcionalidades/admin/componentes/RankRow";
import { Text } from "@/compartido/ui/Text";
import { Radius, Spacing, Type, Weight, useColors } from "@/compartido/constantes/theme";
import { useCuentas } from "@/funcionalidades/admin/hooks/useCuentas";
import { PERIODOS, useMetricas } from "@/funcionalidades/admin/hooks/useMetricas";
import { useTramites } from "@/funcionalidades/admin/hooks/useTramites";
import { rolesDePersonal, type AuthUser } from "@/compartido/sesion/auth";
import {
  esQuejasPorTramite,
  type ConsultaSinRespuestaApi,
  type ConsultasPorTramiteApi,
  type QuejasPorTramiteApi,
  type ResumenDeConsultasApi,
  type SatisfaccionApi,
} from "@/compartido/lib/backend";
import { formatDate } from "@/compartido/utils/date";
import { Screen } from "@/compartido/ui/Screen";
import { PageHeader } from "@/compartido/ui/PageHeader";
import { SectionTitle } from "@/compartido/ui/SectionTitle";
import { CountUp } from "@/compartido/ui/CountUp";
import { Segmented } from "@/compartido/ui/Segmented";
import { StatCard } from "@/compartido/ui/StatCard";
import { StatGrid } from "@/compartido/ui/StatGrid";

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

const SOLO_ADMINISTRACION = "Disponible para Administración";

function textoDeSatisfaccion(satisfaccion: SatisfaccionApi | QuejasPorTramiteApi | null) {
  if (esQuejasPorTramite(satisfaccion)) return SOLO_ADMINISTRACION;
  if (!satisfaccion) return "respuestas útiles";
  if (satisfaccion.total === 0) return "sin calificaciones";
  return `${satisfaccion.utiles} útiles de ${satisfaccion.total}`;
}

function valorDeSatisfaccion(satisfaccion: SatisfaccionApi | QuejasPorTramiteApi | null) {
  if (!satisfaccion || esQuejasPorTramite(satisfaccion) || satisfaccion.satisfaccion === null) return null;
  return satisfaccion.satisfaccion;
}

// Las cifras del chat salen de /metricas/resumen y /metricas/calificaciones, en el período elegido.
// Sin respuesta y aclaraciones no tienen trámite: el server no las atribuye a un sector y al
// Empleado se las manda en null. Tampoco le manda la satisfacción. Para él, esas cifras van en n/a.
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
  const sinDato = cargando ? "—" : "n/a";
  return (
    <StatGrid>
      <StatCard
        label="Consultas respondidas"
        value={datos ? datos.respuestas.encontradas : null}
        hint="encontraron un trámite"
        icon="eye"
        tone="info"
      />
      <StatCard
        label="Sin respuesta"
        value={datos ? datos.respuestas.sinRespuesta : null}
        textoSinValor={sinDato}
        hint={veSinRespuesta ? "no encontraron trámite" : SOLO_ADMINISTRACION}
        icon="bulb"
        tone="brand"
      />
      <StatCard
        label="Aclaraciones"
        value={datos ? datos.aclaraciones : null}
        textoSinValor={sinDato}
        hint={veSinRespuesta ? "el chat pidió precisar" : SOLO_ADMINISTRACION}
        icon="chat"
        tone="muted"
      />
      <StatCard
        label="Satisfacción"
        value={cargando ? null : valorDeSatisfaccion(satisfaccion)}
        textoSinValor={sinDato}
        sufijo="%"
        hint={textoDeSatisfaccion(satisfaccion)}
        icon="checkDouble"
        tone="ok"
      />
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
      {usuariosPorRol.map((r) => (
        <HBarRow
          key={r.label}
          label={r.label}
          value={r.count}
          max={maximo}
          color={C.info}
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
        <View style={{ width: `${porcentajeActivos}%`, backgroundColor: C.ok }} />
        <View style={{ width: `${100 - porcentajeActivos}%`, backgroundColor: C.border }} />
      </View>
      <View style={styles.splitLegend}>
        <View style={styles.splitCell}>
          <View style={[styles.legendDot, { backgroundColor: C.ok }]} />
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

// Las consultas sin respuesta no encontraron trámite, así que no son de ningún sector: el Empleado
// recibe una lista vacía, y se le muestra el aviso en lugar de "No hay consultas sin respuesta".
function BloqueConsultasSinRespuesta({
  sinRespuesta,
  veSinRespuesta,
}: {
  sinRespuesta: ConsultaSinRespuestaApi[];
  veSinRespuesta: boolean;
}) {
  const C = useColors();
  return (
    <View style={[styles.block, styles.blockNext, { gap: Spacing[2] }]}>
      <Text style={[Type.cardTitle, { color: C.ink }]}>
        Consultas sin respuesta
      </Text>
      {!veSinRespuesta && (
        <Text style={[Type.meta, { color: C.ink2 }]}>
          {SOLO_ADMINISTRACION}. Son preguntas que no encontraron ningún trámite, así que no pertenecen a un sector.
        </Text>
      )}
      {veSinRespuesta && sinRespuesta.slice(0, 10).map((c) => (
        <View key={c.id} style={styles.consultaSin}>
          <Text style={[Type.body, { color: C.ink }]}>{c.textoConsulta}</Text>
          <Text style={[Type.meta, { color: C.ink2 }]}>{formatDate(c.fecha)}</Text>
        </View>
      ))}
      {veSinRespuesta && sinRespuesta.length === 0 && (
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
    { label: "Aceptados", value: tramitesAceptados, color: C.ok },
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

      {!!errorMetricas && (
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

      <BloqueConsultasSinRespuesta sinRespuesta={sinRespuesta} veSinRespuesta={veSinRespuesta} />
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
  consultaSin: {
    gap: 2,
    paddingVertical: Spacing[2],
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

export { ErrorBoundary } from "@/compartido/ui/PantallaConError";
