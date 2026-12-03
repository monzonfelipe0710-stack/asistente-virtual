import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type ViewInstance } from "react-native";

import { Badge } from "@/componentes/ui/Badge";
import { Btn } from "@/componentes/ui/Btn";
import { Field } from "@/componentes/ui/Field";
import { Icon } from "@/componentes/ui/Icon";
import { Input } from "@/componentes/ui/Input";
import { PageHeader } from "@/componentes/ui/PageHeader";
import { Screen, useVolverArriba } from "@/componentes/ui/Screen";
import { Select } from "@/componentes/ui/Select";
import { Text } from "@/componentes/ui/Text";
import { Radius, Spacing, Type, Weight, useColors } from "@/tema/theme";
import { useTramites } from "@/hooks/useTramites";
import { useAuth } from "@/estado/AuthContext";
import {
  esQuejasPorTramite,
  mensajeDeError,
  pedirCalificaciones,
  pedirSatisfaccion,
  type FiltrosDeCalificaciones,
  type FiltrosDeMetricas,
  type QuejasPorTramiteApi,
  type ReporteDeCalificacionesApi,
} from "@/servicios/backend";
import { formatDate } from "@/utilidades/date";

const TODOS_LOS_TRAMITES = "Todos";
const OPCIONES_DE_CALIFICACION = ["Todas", "Útil", "No útil"] as const;
const POR_PAGINA = 20;
const FORMATO_DE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function formatDateTime(d: Date): string {
  const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${formatDate(d)}, ${hora}`;
}

function esFechaValida(texto: string) {
  if (!FORMATO_DE_FECHA.test(texto)) return false;
  const anio = Number(texto.slice(0, 4));
  const mes = Number(texto.slice(5, 7));
  const dia = Number(texto.slice(8, 10));
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

function formatearFecha(texto: string) {
  const numeros = texto.replace(/\D/g, "").slice(0, 8);
  if (numeros.length <= 4) return numeros;
  if (numeros.length <= 6) return `${numeros.slice(0, 4)}-${numeros.slice(4)}`;
  return `${numeros.slice(0, 4)}-${numeros.slice(4, 6)}-${numeros.slice(6)}`;
}

type Calificacion = (typeof OPCIONES_DE_CALIFICACION)[number];

type AnchoEnPorcentaje = `${number}%`;

interface FilaDeDesglose {
  nombre: string;
  cantidad: number;
}

type Queja = QuejasPorTramiteApi["porTramite"][number];

function textosDeMotivos(queja: Queja) {
  const textos: string[] = [];
  for (const motivo of queja.porMotivo) {
    if (Number(motivo.cantidad) > 0) {
      textos.push(`${motivo.motivo}: ${motivo.cantidad}`);
    }
  }
  if (queja.sinMotivo > 0) {
    textos.push(`Sin motivo: ${queja.sinMotivo}`);
  }
  return textos;
}

interface Pedido {
  desde: string;
  hasta: string;
  tramiteId: number | null;
  calificacion: number | null;
  page: number;
  version: number;
}

function Metrica({
  etiqueta,
  valor,
  detalle,
  ancho,
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  ancho: AnchoEnPorcentaje;
}) {
  const C = useColors();
  return (
    <View style={[styles.metrica, { flexBasis: ancho, backgroundColor: C.surface, borderColor: C.border }]}>
      <Text style={[Type.label, { color: C.ink2 }]}>{etiqueta}</Text>
      <Text style={[Type.figure, { color: C.ink }]}>{valor}</Text>
      <Text style={[Type.meta, { color: C.ink3 }]}>{detalle}</Text>
    </View>
  );
}

function Desglose({
  titulo,
  filas,
  vacio,
  ancho,
}: {
  titulo: string;
  filas: FilaDeDesglose[];
  vacio: string;
  ancho: boolean;
}) {
  const C = useColors();
  let maximo = 0;
  for (const fila of filas) {
    if (fila.cantidad > maximo) maximo = fila.cantidad;
  }

  return (
    <View
      style={[
        styles.tarjeta,
        styles.desglose,
        { backgroundColor: C.surface, borderColor: C.border },
        ancho ? styles.mitad : null,
      ]}
    >
      <Text style={[Type.cardTitle, { color: C.ink }]}>{titulo}</Text>
      {filas.length === 0 ? (
        <Text style={[Type.meta, { color: C.ink3 }]}>{vacio}</Text>
      ) : (
        filas.map((fila) => {
          const porcentaje = maximo > 0 ? (fila.cantidad / maximo) * 100 : 0;
          return (
            <View key={fila.nombre} style={styles.desgloseFila}>
              <View style={styles.desgloseTexto}>
                <Text style={[Type.meta, { color: C.ink, flexShrink: 1 }]} numberOfLines={2}>
                  {fila.nombre}
                </Text>
                <Text style={[Type.metaStrong, { color: C.ink, fontWeight: Weight.bold }]}>{fila.cantidad}</Text>
              </View>
              <View style={[styles.pista, { backgroundColor: C.surface2 }]}>
                <View style={[styles.relleno, { width: `${porcentaje}%`, backgroundColor: C.accent }]} />
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

// Solo para el Empleado: los "no me sirvió" de cada trámite de sus sectores, de más a menos, con
// el desglose por motivo. El server no le manda porcentajes, útiles ni textos de las consultas.
function QuejasPorTramite({ quejas, ancho }: { quejas: QuejasPorTramiteApi["porTramite"]; ancho: boolean }) {
  const C = useColors();
  let maximo = 1;
  if (quejas.length > 0) {
    maximo = Math.max(1, quejas[0].noUtiles);
  }

  return (
    <View
      style={[
        styles.tarjeta,
        styles.desglose,
        { backgroundColor: C.surface, borderColor: C.border },
        ancho ? styles.mitad : null,
      ]}
    >
      <Text style={[Type.cardTitle, { color: C.ink }]}>Quejas por trámite</Text>
      {quejas.length === 0 ? (
        <Text style={[Type.meta, { color: C.ink3 }]}>Tus trámites no tienen quejas en este período.</Text>
      ) : (
        quejas.map((queja) => {
          const motivos = textosDeMotivos(queja);
          const porcentaje = (queja.noUtiles / maximo) * 100;
          return (
            <View key={queja.tramiteId} style={styles.desgloseFila}>
              <View style={styles.desgloseTexto}>
                <Text style={[Type.meta, { color: C.ink, flexShrink: 1 }]} numberOfLines={2}>
                  {queja.nombre ?? `Trámite #${queja.tramiteId}`}
                </Text>
                <Text style={[Type.metaStrong, { color: C.ink, fontWeight: Weight.bold }]}>{queja.noUtiles}</Text>
              </View>
              <View style={[styles.pista, { backgroundColor: C.surface2 }]}>
                <View style={[styles.relleno, { width: `${porcentaje}%`, backgroundColor: C.bad }]} />
              </View>
              {motivos.length > 0 && <Text style={[Type.meta, { color: C.ink3 }]}>{motivos.join(" · ")}</Text>}
            </View>
          );
        })
      )}
    </View>
  );
}

function Paginado({
  pagina,
  paginas,
  cargando,
  onIrA,
}: {
  pagina: number;
  paginas: number;
  cargando: boolean;
  onIrA: (pagina: number) => void;
}) {
  const C = useColors();
  return (
    <View style={[styles.paginado, { borderTopColor: C.border }]}>
      <Text style={[Type.meta, { color: C.ink2 }]}>{`Página ${pagina} de ${paginas}`}</Text>
      <View style={styles.paginadoBotones}>
        <Btn
          label="Anterior"
          variant="secondary"
          size="md"
          onPress={() => onIrA(Math.max(1, pagina - 1))}
          disabled={cargando || pagina <= 1}
        />
        <Btn
          label="Siguiente"
          variant="secondary"
          size="md"
          onPress={() => onIrA(Math.min(paginas, pagina + 1))}
          disabled={cargando || pagina >= paginas}
        />
      </View>
    </View>
  );
}

// Después de cambiar de página lleva al principio de la lista de opiniones (no al tope: la lista
// está debajo de los filtros y del resumen). Espera a que termine la carga, porque mientras
// carga el resumen y la lista no se muestran y la pantalla cambia de alto. Va dentro de Screen
// y siempre montado, para poder usar useVolverArriba.
function LlevarALaListaAlCargar({
  cargando,
  pendienteRef,
  listaRef,
}: {
  cargando: boolean;
  pendienteRef: React.RefObject<boolean>;
  listaRef: React.RefObject<ViewInstance | null>;
}) {
  const volverArriba = useVolverArriba();

  useEffect(() => {
    if (cargando || !pendienteRef.current) return;
    pendienteRef.current = false;
    const id = setTimeout(() => volverArriba(listaRef.current), 50);
    return () => clearTimeout(id);
  }, [cargando, pendienteRef, listaRef, volverArriba]);

  return null;
}

export default function Calificaciones() {
  const C = useColors();
  const { width } = useWindowDimensions();
  const ancho = width >= 1024;
  const mediano = width >= 640;

  const { userRole } = useAuth();
  const esSuper = userRole === "Administración";
  const { tramites, sectores, cargando: tramitesCargando, error: tramitesError } = useTramites();

  const opiniones = useRef<ViewInstance>(null);
  const irALaLista = useRef(false);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [tramite, setTramite] = useState(TODOS_LOS_TRAMITES);
  const [calificacion, setCalificacion] = useState<Calificacion>("Todas");
  const [errorDeFiltro, setErrorDeFiltro] = useState("");

  const [pedido, setPedido] = useState<Pedido>({
    desde: "",
    hasta: "",
    tramiteId: null,
    calificacion: null,
    page: 1,
    version: 0,
  });
  const [reporte, setReporte] = useState<ReporteDeCalificacionesApi | null>(null);
  const [quejas, setQuejas] = useState<QuejasPorTramiteApi["porTramite"]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [abiertas, setAbiertas] = useState<number[]>([]);

  useEffect(() => {
    let activo = true;
    const filtros: FiltrosDeCalificaciones = { page: pedido.page, limit: POR_PAGINA };
    if (pedido.desde) filtros.desde = pedido.desde;
    if (pedido.hasta) filtros.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtros.tramiteId = pedido.tramiteId;
    if (pedido.calificacion !== null) filtros.calificacion = pedido.calificacion;

    // Las quejas por trámite son solo del Empleado; usan los mismos filtros de fecha y trámite.
    const filtrosDeQuejas: FiltrosDeMetricas = {};
    if (pedido.desde) filtrosDeQuejas.desde = pedido.desde;
    if (pedido.hasta) filtrosDeQuejas.hasta = pedido.hasta;
    if (pedido.tramiteId !== null) filtrosDeQuejas.tramiteId = pedido.tramiteId;
    const pedidoDeQuejas = esSuper ? Promise.resolve(null) : pedirSatisfaccion(filtrosDeQuejas);

    Promise.all([pedirCalificaciones(filtros), pedidoDeQuejas])
      .then(([datos, datosDeQuejas]) => {
        if (!activo) return;
        setQuejas(esQuejasPorTramite(datosDeQuejas) ? datosDeQuejas.porTramite : []);
        if (
          !datos?.resumen ||
          !Array.isArray(datos.items) ||
          !Array.isArray(datos.resumen.porMotivo) ||
          !Array.isArray(datos.resumen.porTopico)
        ) {
          setReporte(null);
          setError("El servidor devolvió un formato inesperado para las calificaciones.");
          return;
        }
        setReporte(datos);
        setError("");
      })
      .catch((e) => {
        if (!activo) return;
        setReporte(null);
        setError(mensajeDeError(e, "No se pudieron cargar las calificaciones."));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [pedido, esSuper]);

  function pedirDeNuevo(cambios: Partial<Pedido>) {
    setCargando(true);
    setAbiertas([]);
    setPedido((anterior) => ({ ...anterior, ...cambios }));
  }

  function aplicarFiltros() {
    const desdeLimpio = desde.trim();
    const hastaLimpio = hasta.trim();
    if ((desdeLimpio && !esFechaValida(desdeLimpio)) || (hastaLimpio && !esFechaValida(hastaLimpio))) {
      setErrorDeFiltro("Escribí una fecha real con año, mes y día, por ejemplo 2026-11-04.");
      return;
    }
    if (desdeLimpio && hastaLimpio && desdeLimpio > hastaLimpio) {
      setErrorDeFiltro("La fecha “desde” no puede ser posterior a “hasta”.");
      return;
    }
    setErrorDeFiltro("");

    let tramiteId: number | null = null;
    if (tramite !== TODOS_LOS_TRAMITES) {
      const elegido = tramites.find((t) => t.nombre === tramite);
      if (elegido) tramiteId = elegido.id;
    }

    let valor: number | null = null;
    if (calificacion === "Útil") valor = 1;
    if (calificacion === "No útil") valor = 0;

    pedirDeNuevo({ desde: desdeLimpio, hasta: hastaLimpio, tramiteId, calificacion: valor, page: 1 });
  }

  function limpiarFiltros() {
    setDesde("");
    setHasta("");
    setTramite(TODOS_LOS_TRAMITES);
    setCalificacion("Todas");
    setErrorDeFiltro("");
    pedirDeNuevo({ desde: "", hasta: "", tramiteId: null, calificacion: null, page: 1 });
  }

  function alternarRespuesta(id: number) {
    if (abiertas.includes(id)) {
      setAbiertas(abiertas.filter((abiertaId) => abiertaId !== id));
    } else {
      setAbiertas([...abiertas, id]);
    }
  }

  const resumen = reporte?.resumen;
  let total = 0;
  if (reporte) {
    const totalDelServidor = Number(reporte.total ?? reporte.resumen.total);
    if (!Number.isNaN(totalDelServidor)) total = totalDelServidor;
  }
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const motivos: FilaDeDesglose[] = [];
  const topicos: FilaDeDesglose[] = [];
  if (resumen) {
    for (const fila of resumen.porMotivo) {
      motivos.push({ nombre: fila.motivo, cantidad: Number(fila.cantidad) || 0 });
    }
    motivos.push({ nombre: "Sin motivo", cantidad: resumen.sinMotivo || 0 });
    for (const fila of resumen.porTopico) {
      topicos.push({ nombre: fila.topico, cantidad: Number(fila.cantidad) || 0 });
    }
  }

  let satisfaccion = "Sin datos";
  if (resumen && typeof resumen.satisfaccion === "number" && Number.isFinite(resumen.satisfaccion)) {
    satisfaccion = `${resumen.satisfaccion.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;
  }

  function cifra(valor: number | undefined) {
    if (cargando || valor === undefined) return "—";
    return String(valor);
  }

  // El Empleado solo puede filtrar por los trámites de sus sectores: los demás no tienen calificaciones para él.
  let tramitesDelFiltro = tramites;
  if (!esSuper) {
    const idsDeSusSectores = sectores.map((sector) => sector.id);
    tramitesDelFiltro = tramites.filter((elemento) => idsDeSusSectores.includes(elemento.sectorId));
  }
  const opcionesDeTramite = [TODOS_LOS_TRAMITES, ...tramitesDelFiltro.map((elemento) => elemento.nombre)];
  let textoSinTramites = "No hay trámites con ese nombre.";
  if (!esSuper) {
    textoSinTramites = "No hay trámites de tus sectores con ese nombre.";
  }

  let anchoDeColumna: AnchoEnPorcentaje = "100%";
  if (ancho) anchoDeColumna = "22%";
  else if (mediano) anchoDeColumna = "45%";
  const anchoDeFiltro = anchoDeColumna;
  const anchoDeMetrica = anchoDeColumna;

  let avisoDeTramites = "";
  if (tramitesCargando) avisoDeTramites = "Cargando trámites…";
  else if (tramitesError) avisoDeTramites = "No disponible";

  let mensajeDeFiltro = "";
  if (errorDeFiltro) mensajeDeFiltro = errorDeFiltro;
  else if (tramitesError) mensajeDeFiltro = `Filtro de trámites: ${tramitesError}`;

  const mostrarReporte = !cargando && error === "" && reporte !== null;

  let estado = `${total} valoraciones en el resultado`;
  if (cargando) estado = "Cargando calificaciones…";
  else if (error) estado = "No se pudieron actualizar los datos";

  return (
    <Screen>
      <LlevarALaListaAlCargar cargando={cargando} pendienteRef={irALaLista} listaRef={opiniones} />
      <PageHeader
        title="Calificaciones"
        description={
          esSuper
            ? "Seguimiento de las valoraciones de la ciudadanía para conocer la utilidad de las respuestas y detectar oportunidades de mejora."
            : "Los “no me sirvió” de tus trámites y sus motivos, para saber qué información corregir."
        }
      />

      <View style={[styles.tarjeta, styles.filtros, { backgroundColor: C.surface, borderColor: C.border }]}>
        <View style={styles.filtrosCampos}>
          <View style={{ flexGrow: 1, flexBasis: anchoDeFiltro }}>
            <Field label="Desde">
              <Input
                value={desde}
                onChangeText={(texto) => setDesde(formatearFecha(texto))}
                placeholder="AAAA-MM-DD"
                autoCapitalize="none"
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={10}
              />
            </Field>
          </View>
          <View style={{ flexGrow: 1, flexBasis: anchoDeFiltro }}>
            <Field label="Hasta">
              <Input
                value={hasta}
                onChangeText={(texto) => setHasta(formatearFecha(texto))}
                placeholder="AAAA-MM-DD"
                autoCapitalize="none"
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={10}
              />
            </Field>
          </View>
          <View style={{ flexGrow: 1, flexBasis: anchoDeFiltro }}>
            <Field label="Trámite">
              {avisoDeTramites !== "" ? (
                <Text style={[Type.meta, styles.selectInactivo, { color: C.ink3, borderColor: C.border }]}>
                  {avisoDeTramites}
                </Text>
              ) : (
                <Select
                  value={tramite}
                  options={opcionesDeTramite}
                  onChange={setTramite}
                  buscable
                  placeholderDeBusqueda="Buscar trámite por nombre"
                  textoSinResultados={textoSinTramites}
                />
              )}
            </Field>
          </View>
          <View style={{ flexGrow: 1, flexBasis: anchoDeFiltro }}>
            <Field label="Calificación">
              <Select value={calificacion} options={OPCIONES_DE_CALIFICACION} onChange={setCalificacion} />
            </Field>
          </View>
        </View>

        <View style={[styles.filtrosBotones, mediano ? styles.filtrosBotonesEnLinea : null]}>
          <Btn label="Aplicar filtros" size="md" onPress={aplicarFiltros} disabled={cargando} style={mediano ? null : styles.botonCompleto} />
          <Btn label="Limpiar" variant="secondary" size="md" onPress={limpiarFiltros} disabled={cargando} style={mediano ? null : styles.botonCompleto} />
        </View>

        {mensajeDeFiltro !== "" && (
          <Text style={[Type.meta, { color: C.bad }]} accessibilityRole="alert">
            {mensajeDeFiltro}
          </Text>
        )}
      </View>

      <View style={styles.estado}>
        <Text style={[Type.meta, { color: C.ink2, flexShrink: 1 }]} accessibilityLiveRegion="polite">
          {estado}
        </Text>
        <Btn
          label={cargando ? "Cargando…" : "Actualizar datos"}
          icon="sync"
          variant="ghost"
          size="md"
          onPress={() => pedirDeNuevo({ version: pedido.version + 1 })}
          disabled={cargando}
        />
      </View>

      {error !== "" && (
        <View style={[styles.alerta, { backgroundColor: C.badBg, borderColor: C.bad }]} accessibilityRole="alert">
          <Text style={[Type.meta, { color: C.bad }]}>{error}</Text>
        </View>
      )}

      {esSuper ? (
        <View style={styles.metricas}>
          <Metrica etiqueta="Valoraciones" valor={cifra(resumen?.total)} detalle="Total con los filtros aplicados" ancho={anchoDeMetrica} />
          <Metrica etiqueta="Respuestas útiles" valor={cifra(resumen?.utiles)} detalle="Calificaciones positivas" ancho={anchoDeMetrica} />
          <Metrica etiqueta="Respuestas no útiles" valor={cifra(resumen?.noUtiles)} detalle="Calificaciones negativas" ancho={anchoDeMetrica} />
          <Metrica
            etiqueta="Satisfacción"
            valor={cargando || !resumen ? "—" : satisfaccion}
            detalle="Porcentaje de respuestas útiles"
            ancho={anchoDeMetrica}
          />
        </View>
      ) : (
        <View style={styles.metricas}>
          <Metrica
            etiqueta="No me sirvió"
            valor={cifra(resumen?.noUtiles)}
            detalle="Quejas de tus trámites con los filtros aplicados"
            ancho="100%"
          />
        </View>
      )}

      {mostrarReporte && (
        <>
          <View style={[styles.desgloses, ancho ? styles.desglosesEnLinea : null]}>
            <Desglose
              titulo="Motivos de respuestas no útiles"
              filas={motivos}
              vacio="Todavía no hay motivos para mostrar."
              ancho={ancho}
            />
            {esSuper ? (
              <Desglose
                titulo="Consultas por tópico"
                filas={topicos}
                vacio="Todavía no hay tópicos registrados."
                ancho={ancho}
              />
            ) : (
              <QuejasPorTramite quejas={quejas} ancho={ancho} />
            )}
          </View>

          <View
            ref={opiniones}
            style={[styles.tarjeta, styles.opiniones, { backgroundColor: C.surface, borderColor: C.border }]}
          >
            <View style={[styles.opinionesCabecera, { borderBottomColor: C.border }]}>
              <Text style={[Type.cardTitle, { color: C.ink, flexShrink: 1 }]}>Opiniones de la ciudadanía</Text>
            </View>

            {reporte.items.length === 0 ? (
              <Text style={[Type.meta, styles.sinResultados, { color: C.ink3 }]}>
                No hay calificaciones para los filtros seleccionados.
              </Text>
            ) : (
              reporte.items.map((item, i) => {
                const abierta = abiertas.includes(item.id);
                const esUtil = item.calificacion === 1;

                let fecha = "Fecha no disponible";
                if (item.fecha) fecha = formatDateTime(new Date(item.fecha));

                let titulo = "";
                if (esSuper) titulo = item.textoConsulta || "Consulta sin texto";
                else titulo = item.tramite?.nombre ?? "Trámite sin nombre";

                const tieneRespuesta = Boolean(item.respuesta);
                const tieneMotivo = Boolean(item.motivoCalificacion);
                const tieneTopico = Boolean(item.topico);
                const muestraTramiteId = esSuper && item.tramiteId !== null && item.tramiteId !== undefined;
                const tieneDatos = tieneMotivo || tieneTopico || muestraTramiteId;

                return (
                  <View
                    key={item.id}
                    style={[styles.opinion, i > 0 ? { borderTopWidth: 1, borderTopColor: C.border } : null]}
                  >
                    <View style={styles.opinionCabecera}>
                      <Text style={[Type.meta, { color: C.ink3 }]}>{fecha}</Text>
                      <Badge label={esUtil ? "Útil" : "No útil"} tone={esUtil ? "ok" : "bad"} />
                    </View>
                    {/* Al Empleado no le llega el texto de la consulta: se muestra el trámite. */}
                    <Text style={[Type.bodyStrong, { color: C.ink }]}>{titulo}</Text>
                    {tieneRespuesta && (
                      <>
                        <Pressable
                          onPress={() => alternarRespuesta(item.id)}
                          accessibilityRole="button"
                          accessibilityState={{ expanded: abierta }}
                          style={styles.verRespuesta}
                        >
                          <Icon name={abierta ? "chevronDown" : "chevronRight"} size={18} color={C.accentText} />
                          <Text style={[Type.metaStrong, { color: C.accentText }]}>
                            {abierta ? "Ocultar respuesta" : "Ver respuesta"}
                          </Text>
                        </Pressable>
                        {abierta && <Text style={[Type.meta, { color: C.ink2 }]}>{item.respuesta}</Text>}
                      </>
                    )}
                    {tieneDatos && (
                      <View style={styles.opinionDatos}>
                        {tieneMotivo && (
                          <Text style={[Type.meta, { color: C.ink3 }]}>{`Motivo: ${item.motivoCalificacion}`}</Text>
                        )}
                        {tieneTopico && <Text style={[Type.meta, { color: C.ink3 }]}>{`Tópico: ${item.topico}`}</Text>}
                        {muestraTramiteId && (
                          <Text style={[Type.meta, { color: C.ink3 }]}>{`Trámite #${item.tramiteId}`}</Text>
                        )}
                      </View>
                    )}
                  </View>
                );
              })
            )}

            <Paginado
              pagina={pedido.page}
              paginas={paginas}
              cargando={cargando}
              onIrA={(page) => {
                irALaLista.current = true;
                pedirDeNuevo({ page });
              }}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  filtros: {
    gap: Spacing[4],
    padding: Spacing[5],
  },
  filtrosCampos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing[4],
  },
  filtrosBotones: {
    gap: Spacing[2],
  },
  filtrosBotonesEnLinea: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  botonCompleto: {
    alignSelf: "stretch",
  },
  selectInactivo: {
    minHeight: 56,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    borderWidth: 1,
    borderRadius: Radius.xl,
  },
  estado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[3],
    marginTop: Spacing[4],
  },
  alerta: {
    marginTop: Spacing[3],
    padding: Spacing[4],
    borderRadius: Radius.xl,
    borderWidth: 1,
  },
  metricas: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing[3],
    marginTop: Spacing[4],
  },
  metrica: {
    flexGrow: 1,
    gap: Spacing[1],
    padding: Spacing[5],
    borderRadius: Radius["2xl"],
    borderWidth: 1,
  },
  desgloses: {
    gap: Spacing[4],
    marginTop: Spacing[5],
  },
  desglosesEnLinea: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  mitad: {
    flex: 1,
    minWidth: 0,
  },
  desglose: {
    gap: Spacing[4],
    padding: Spacing[5],
  },
  desgloseFila: {
    gap: Spacing[1],
  },
  desgloseTexto: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing[3],
  },
  pista: {
    height: 8,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  relleno: {
    height: "100%",
    borderRadius: Radius.full,
  },
  opiniones: {
    marginTop: Spacing[8],
    overflow: "hidden",
  },
  opinionesCabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[3],
    padding: Spacing[5],
    borderBottomWidth: 1,
  },
  sinResultados: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[10],
    textAlign: "center",
  },
  opinion: {
    gap: Spacing[2],
    padding: Spacing[5],
  },
  opinionCabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[2],
  },
  verRespuesta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: Spacing[1],
    minHeight: 44,
  },
  opinionDatos: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: Spacing[4],
    rowGap: Spacing[1],
  },
  paginado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing[3],
    padding: Spacing[5],
    borderTopWidth: 1,
  },
  paginadoBotones: {
    flexDirection: "row",
    gap: Spacing[2],
  },
});
