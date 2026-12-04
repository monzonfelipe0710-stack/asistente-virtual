import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions, type ViewInstance } from "react-native";

import { Desglose } from "@/components/admin/desglose";
import { LlevarALaListaAlCargar } from "@/components/admin/llevar-a-la-lista-al-cargar";
import { Metrica } from "@/components/admin/metrica";
import { Opinion } from "@/components/admin/opinion";
import { Paginado } from "@/components/admin/paginado";
import { QuejasPorTramite } from "@/components/admin/quejas-por-tramite";
import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { Select } from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { OPCIONES_DE_CALIFICACION, TODOS_LOS_TRAMITES } from "@/constants/calificaciones";
import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { useCalificaciones } from "@/hooks/use-calificaciones";
import { useTramites } from "@/hooks/use-tramites";
import { useSesionActual } from "@/hooks/use-sesion";
import type { AnchoEnPorcentaje, Calificacion, Pedido } from "@/types/calificaciones";
import { armarOpinion, armarPedido, resumirReporte, validarFiltros } from "@/utils/calificaciones";
import { formatearFecha } from "@/utils/fecha-de-filtro";

export default function Calificaciones() {
  const C = useColors();
  const { width } = useWindowDimensions();
  const ancho = width >= 1024;
  const mediano = width >= 640;

  const { userRole } = useSesionActual();
  const esSuper = userRole === "Administración";
  const { tramites, sectores, cargando: tramitesCargando, error: tramitesError } = useTramites();

  const opiniones = useRef<ViewInstance>(null);
  const irALaLista = useRef(false);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [tramite, setTramite] = useState(TODOS_LOS_TRAMITES);
  const [calificacion, setCalificacion] = useState<Calificacion>("Todas");
  const [errorDeFiltro, setErrorDeFiltro] = useState("");

  const {
    pedido,
    reporte,
    quejas,
    cargando,
    error,
    pedirDeNuevo: pedirCalificacionesDeNuevo,
  } = useCalificaciones(esSuper);
  const [abiertas, setAbiertas] = useState<number[]>([]);

  function pedirDeNuevo(cambios: Partial<Pedido>) {
    setAbiertas([]);
    pedirCalificacionesDeNuevo(cambios);
  }

  function aplicarFiltros() {
    const mensaje = validarFiltros(desde, hasta);
    if (mensaje !== "") {
      setErrorDeFiltro(mensaje);
      return;
    }
    setErrorDeFiltro("");

    pedirDeNuevo(armarPedido({ desde, hasta, tramite, calificacion }, tramites));
  }

  function limpiarFiltros() {
    setDesde("");
    setHasta("");
    setTramite(TODOS_LOS_TRAMITES);
    setCalificacion("Todas");
    setErrorDeFiltro("");
    pedirDeNuevo({ desde: "", hasta: "", tramiteId: null, calificacion: null, page: 1 });
  }

  const alternarRespuesta = useCallback((id: number) => {
    setAbiertas((anteriores) => {
      if (anteriores.includes(id)) {
        return anteriores.filter((abiertaId) => abiertaId !== id);
      }
      return [...anteriores, id];
    });
  }, []);

  const resumen = reporte?.resumen;
  const resumenDelReporte = useMemo(() => resumirReporte(reporte), [reporte]);
  const { total, paginas, motivos, topicos, satisfaccion } = resumenDelReporte;
  const opinionesVista = useMemo(() => {
    if (reporte === null) return [];
    return reporte.items.map((item) => armarOpinion(item, esSuper));
  }, [reporte, esSuper]);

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

            {opinionesVista.length === 0 ? (
              <Text style={[Type.meta, styles.sinResultados, { color: C.ink3 }]}>
                No hay calificaciones para los filtros seleccionados.
              </Text>
            ) : (
              opinionesVista.map((opinion, i) => (
                <Opinion
                  key={opinion.id}
                  opinion={opinion}
                  abierta={abiertas.includes(opinion.id)}
                  indice={i}
                  onAlternar={alternarRespuesta}
                />
              ))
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
  desgloses: {
    gap: Spacing[4],
    marginTop: Spacing[5],
  },
  desglosesEnLinea: {
    flexDirection: "row",
    alignItems: "flex-start",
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
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
