import { useRouter } from "expo-router";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { Aparecer, RellenoQueCrece } from "@/components/ui/aparecer";
import { Badge } from "@/components/ui/badge";
import { Btn } from "@/components/ui/btn";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { StatCard } from "@/components/ui/stat-card";
import { StatGrid } from "@/components/ui/stat-grid";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useSesionActual } from "@/hooks/use-sesion";
import { useColors } from "@/hooks/use-colors";
import { useCuentas } from "@/hooks/use-cuentas";
import { useMetricas } from "@/hooks/use-metricas";
import { usePermisos } from "@/hooks/use-permisos";
import { useTramites } from "@/hooks/use-tramites";
import { formatDate } from "@/utils/date";

function Seccion({
  titulo,
  detalle,
  children,
}: {
  titulo: string;
  detalle?: React.ReactNode;
  children: React.ReactNode;
}) {
  const C = useColors();
  return (
    <View style={[styles.seccion, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.seccionCabecera, { borderBottomColor: C.border }]}>
        <Text style={[Type.cardTitle, { color: C.ink, flexShrink: 1 }]}>{titulo}</Text>
        {typeof detalle === "string" ? (
          <Text style={[Type.overline, { color: C.ink3 }]}>{detalle}</Text>
        ) : (
          detalle
        )}
      </View>
      {children}
    </View>
  );
}

function Vacio({ texto }: { texto: string }) {
  const C = useColors();
  return <Text style={[Type.meta, styles.vacio, { color: C.ink3 }]}>{texto}</Text>;
}

function primerNombre(nombreCompleto: string | undefined) {
  if (!nombreCompleto) return "Admin";
  const primero = nombreCompleto.split(" ")[0];
  if (primero === "") return "Admin";
  return primero;
}

function nombreDeTramiteConsultado(consulta: { nombre: string | null; tramiteId: number | null | undefined }) {
  if (consulta.nombre) return consulta.nombre;
  if (consulta.tramiteId === null || consulta.tramiteId === undefined) return "Trámite eliminado";
  return `Trámite #${consulta.tramiteId}`;
}

export default function Resumen() {
  const C = useColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, userRole } = useSesionActual();
  const { can } = usePermisos();
  const esSuper = userRole === "Administración";
  const nombre = primerNombre(user?.name);
  const ancho = width >= 1024;
  const mediano = width >= 640;

  const tramitesHook = useTramites();
  const cuentasHook = useCuentas();
  const metricasHook = useMetricas();

  const tramites = tramitesHook.tramites;
  // El server acota las métricas del Empleado a sus sectores, así que las ven los dos roles.
  const cargando = tramitesHook.cargando || metricasHook.cargando || (esSuper && cuentasHook.cargando);
  const metricasPendientes = !metricasHook.cargando && metricasHook.error !== "";
  const usuariosNoDisponibles = esSuper && !cuentasHook.cargando && cuentasHook.error !== "";
  const hayErrorDeTramites = tramitesHook.error !== "";
  const hayAvisos = hayErrorDeTramites || metricasPendientes || usuariosNoDisponibles;

  function actualizar() {
    tramitesHook.recargar();
    metricasHook.recargar();
    if (esSuper) cuentasHook.recargar();
  }

  const publicados = tramites.filter((t) => t.publicado).length;
  const misTramites = tramites.filter((t) => String(t.encargado?.id) === user?.id);
  const misPublicados = misTramites.filter((t) => t.publicado).length;

  const respuestas = metricasHook.resumen?.respuestas;
  let consultasRegistradas: number | null = null;
  let consultasSinRespuesta: number | null = null;
  if (!cargando && !metricasPendientes && respuestas) {
    consultasRegistradas = respuestas.total;
    consultasSinRespuesta = respuestas.sinRespuesta;
  }

  const aprobados = cuentasHook.usuarios.filter((u) => u.status === "Activo").length;
  const pendientes = cuentasHook.usuarios.filter((u) => u.status === "Pendiente").length;
  let usuariosAprobados: number | null = null;
  if (!cargando && !usuariosNoDisponibles) {
    usuariosAprobados = aprobados;
  }

  function textoDeAyuda(texto: string, noDisponible: boolean) {
    if (cargando) return "Cargando…";
    if (noDisponible) return "Dato no disponible";
    return texto;
  }

  const topConsultados = [...metricasHook.porTramite]
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 6);
  let maxConsulta = 1;
  if (topConsultados.length > 0 && topConsultados[0].cantidad > 0) {
    maxConsulta = topConsultados[0].cantidad;
  }

  let detalleDeMasConsultados: string | undefined = "Tus sectores";
  if (metricasPendientes) detalleDeMasConsultados = "No disponible";
  else if (esSuper) detalleDeMasConsultados = undefined;

  const sinRespuestaRecientes = metricasHook.sinRespuesta.slice(0, 6);

  const recientes = [...tramites]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const anchoDeTarjeta = ancho ? { flexBasis: "22%" as const } : undefined;

  const accesos: { titulo: string; icono: "files" | "checkCircle"; ruta: "/admin/tramites" | "/admin/solicitudes" }[] = [];
  if (can("tramites")) accesos.push({ titulo: "Trámites", icono: "files", ruta: "/admin/tramites" });
  if (can("solicitudes")) accesos.push({ titulo: "Solicitudes", icono: "checkCircle", ruta: "/admin/solicitudes" });

  const rutaDeTodos = can("tramites") ? "/admin/tramites" : "/admin/solicitudes";

  function contenidoDeMasConsultados() {
    if (metricasPendientes) {
      return <Vacio texto="No se pudieron cargar las métricas del chat." />;
    }
    if (topConsultados.length === 0) {
      return <Vacio texto="Todavía no hay consultas registradas." />;
    }
    return (
      <View style={styles.barras}>
        {topConsultados.map((consulta, i) => {
          const nombreTramite = nombreDeTramiteConsultado(consulta);
          const porcentaje = Math.max(4, (consulta.cantidad / maxConsulta) * 100);
          return (
            <Aparecer
              key={consulta.tramiteId ?? "sin-tramite"}
              indice={i}
              style={mediano ? styles.barraFila : styles.barraColumna}
            >
              <Text
                style={[Type.meta, { color: C.ink }, mediano ? styles.barraNombre : null]}
                numberOfLines={mediano ? 1 : 2}
              >
                {nombreTramite}
              </Text>
              <View style={styles.barraDatos}>
                <View style={[styles.barraPista, { backgroundColor: C.surface2 }]}>
                  <RellenoQueCrece porcentaje={porcentaje} color={C.accent} indice={i} style={styles.barraRelleno} />
                </View>
                <Text style={[Type.metaStrong, styles.barraValor, { color: C.ink }]}>{consulta.cantidad}</Text>
              </View>
            </Aparecer>
          );
        })}
      </View>
    );
  }

  function contenidoDeRecientes() {
    if (cargando) {
      return <Vacio texto="Cargando trámites…" />;
    }
    if (recientes.length === 0) {
      return <Vacio texto="Todavía no hay trámites cargados." />;
    }
    return (
      <>
        {ancho && (
          <View style={[styles.fila, styles.filaEnLinea, styles.encabezadoTabla]}>
            <Text style={[Type.overline, styles.colNombre, { color: C.ink3 }]}>Trámite</Text>
            <Text style={[Type.overline, styles.colDato, { color: C.ink3 }]}>Sector</Text>
            <Text style={[Type.overline, styles.colDato, { color: C.ink3 }]}>Encargado</Text>
            <Text style={[Type.overline, styles.colEstado, { color: C.ink3 }]}>Estado</Text>
            <Text style={[Type.overline, styles.colFecha, { color: C.ink3 }]}>Actualizado</Text>
          </View>
        )}
        {recientes.map((t, i) => {
          const sector = t.sector?.nombre || "—";
          const encargado = t.encargado?.nombre || "—";
          const estado = (
            <Badge label={t.publicado ? "Publicado" : "Borrador"} tone={t.publicado ? "ok" : "muted"} />
          );
          const llevaBorde = i > 0 || ancho;
          const borde = llevaBorde ? { borderTopWidth: 1, borderTopColor: C.border } : null;

          if (ancho) {
            return (
              <Aparecer key={t.id} indice={i} style={[styles.fila, styles.filaEnLinea, borde]}>
                <Text style={[Type.rowTitle, styles.colNombre, { color: C.ink }]} numberOfLines={2}>
                  {t.nombre}
                </Text>
                <Text style={[Type.meta, styles.colDato, { color: C.ink2 }]} numberOfLines={2}>
                  {sector}
                </Text>
                <Text style={[Type.meta, styles.colDato, { color: C.ink2 }]} numberOfLines={2}>
                  {encargado}
                </Text>
                <View style={styles.colEstado}>{estado}</View>
                <Text style={[Type.meta, styles.colFecha, { color: C.ink3 }]}>{formatDate(t.updatedAt)}</Text>
              </Aparecer>
            );
          }

          return (
            <Aparecer key={t.id} indice={i} style={[styles.fila, borde]}>
              <Text style={[Type.rowTitle, { color: C.ink }]} numberOfLines={2}>
                {t.nombre}
              </Text>
              <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
                {`${sector} · ${encargado}`}
              </Text>
              <View style={styles.etiquetas}>
                {estado}
                <Text style={[Type.meta, { color: C.ink3 }]}>{formatDate(t.updatedAt)}</Text>
              </View>
            </Aparecer>
          );
        })}
      </>
    );
  }

  return (
    <Screen>
      <PageHeader
        title="Resumen"
        description={
          esSuper
            ? `Hola, ${nombre}. Resumen de trámites, consultas del chat y cuentas de la plataforma.`
            : `Hola, ${nombre}. Resumen de tus trámites y la actividad del panel.`
        }
      >
        <View style={styles.accionesDelEncabezado}>
          {accesos.map((a) => (
            <Btn
              key={a.ruta}
              label={a.titulo}
              icon={a.icono}
              variant="secondary"
              size="md"
              onPress={() => router.push(a.ruta)}
            />
          ))}
          <Btn
            label={cargando ? "Actualizando…" : "Actualizar panel"}
            icon="sync"
            variant="ghost"
            size="md"
            onPress={actualizar}
            disabled={cargando}
          />
        </View>
      </PageHeader>

      {hayAvisos && (
        <View
          style={[styles.alerta, { backgroundColor: C.badBg, borderColor: C.bad }]}
          accessibilityRole="alert"
        >
          {hayErrorDeTramites && <Text style={[Type.meta, { color: C.bad }]}>{tramitesHook.error}</Text>}
          {metricasPendientes && (
            <Text style={[Type.meta, { color: C.bad }]}>
              No se pudieron actualizar todas las métricas del chat. Los indicadores afectados no se muestran como cero.
            </Text>
          )}
          {usuariosNoDisponibles && (
            <Text style={[Type.meta, { color: C.bad }]}>No se pudo consultar el estado de las cuentas de usuario.</Text>
          )}
        </View>
      )}

      <StatGrid>
        {esSuper ? (
          <>
            <StatCard
              label="Trámites publicados"
              value={cargando ? null : publicados}
              icon="files"
              tone="ok"
              hint={cargando ? "Cargando…" : `de ${tramites.length} en total`}
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Consultas registradas"
              value={consultasRegistradas}
              icon="chat"
              tone="info"
              hint={textoDeAyuda("respuestas del chat", metricasPendientes)}
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Consultas sin respuesta"
              value={consultasSinRespuesta}
              icon="bulb"
              tone="warn"
              hint={textoDeAyuda("no encontraron trámite", metricasPendientes)}
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Usuarios aprobados"
              value={usuariosAprobados}
              icon="users"
              tone="brand"
              hint={textoDeAyuda(`${pendientes} pendientes`, usuariosNoDisponibles)}
              style={anchoDeTarjeta}
            />
          </>
        ) : (
          <>
            <StatCard
              label="Mis trámites"
              value={cargando ? null : misTramites.length}
              icon="files"
              tone="brand"
              hint={cargando ? "Cargando…" : `de ${tramites.length} en el sistema`}
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Publicados"
              value={cargando ? null : misPublicados}
              icon="checkCircle"
              tone="ok"
              hint="visibles en el chat"
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Borradores"
              value={cargando ? null : misTramites.length - misPublicados}
              icon="edit"
              tone="muted"
              hint="aún sin publicar"
              style={anchoDeTarjeta}
            />
            <StatCard
              label="Trámites totales"
              value={cargando ? null : tramites.length}
              icon="folder"
              tone="info"
              hint="en toda la plataforma"
              style={anchoDeTarjeta}
            />
          </>
        )}
      </StatGrid>

      {!cargando && (
        <>
          <Seccion
            titulo="Trámites más consultados"
            detalle={detalleDeMasConsultados}
          >
            {contenidoDeMasConsultados()}
          </Seccion>

          {esSuper && (
            <Seccion titulo="Consultas sin respuesta" detalle={`${sinRespuestaRecientes.length} de hasta 50`}>
              {sinRespuestaRecientes.length === 0 ? (
                <Vacio texto="No hay consultas sin respuesta." />
              ) : (
                sinRespuestaRecientes.map((c, i) => (
                  <Aparecer
                    key={c.id}
                    indice={i}
                    style={[
                      styles.fila,
                      mediano ? styles.filaEnLinea : null,
                      i > 0 ? { borderTopWidth: 1, borderTopColor: C.border } : null,
                    ]}
                  >
                    <Text style={[Type.body, { color: C.ink, flexShrink: 1 }]}>
                      {c.textoConsulta || "Consulta sin texto disponible"}
                    </Text>
                    <Text style={[Type.meta, { color: C.ink3 }]}>{formatDate(c.fecha)}</Text>
                  </Aparecer>
                ))
              )}
            </Seccion>
          )}
        </>
      )}

      <Seccion
        titulo="Trámites recientes"
        detalle={<Btn label="Ver todos" variant="ghost" size="md" onPress={() => router.push(rutaDeTodos)} />}
      >
        {contenidoDeRecientes()}
      </Seccion>
    </Screen>
  );
}

const styles = StyleSheet.create({
  accionesDelEncabezado: {
    alignItems: "flex-start",
    gap: Spacing[3],
  },
  alerta: {
    gap: Spacing[1],
    marginBottom: Spacing[4],
    padding: Spacing[4],
    borderRadius: Radius.xl,
    borderWidth: 1,
  },
  seccion: {
    marginTop: Spacing[8],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
    overflow: "hidden",
  },
  seccionCabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[3],
    minHeight: 64,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
  },
  vacio: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[8],
  },
  barras: {
    gap: Spacing[4],
    padding: Spacing[5],
  },
  barraFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[4],
  },
  barraColumna: {
    gap: Spacing[2],
  },
  barraNombre: {
    width: 220,
  },
  barraDatos: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
  },
  barraPista: {
    flex: 1,
    height: 8,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  barraRelleno: {
    height: "100%",
    borderRadius: Radius.full,
  },
  barraValor: {
    minWidth: 32,
    textAlign: "right",
    fontWeight: Weight.bold,
  },
  fila: {
    gap: Spacing[1],
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[4],
  },
  filaEnLinea: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing[4],
  },
  encabezadoTabla: {
    paddingVertical: Spacing[3],
  },
  etiquetas: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing[2],
    marginTop: Spacing[1],
  },
  colNombre: {
    flex: 2,
    minWidth: 0,
  },
  colDato: {
    flex: 1,
    minWidth: 0,
  },
  colEstado: {
    width: 130,
  },
  colFecha: {
    width: 120,
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
