import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { usePagination } from "@/hooks/use-pagination";
import { useTramites } from "@/hooks/use-tramites";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import type { TramiteApi } from "@/types/api";
import { formatearCosto } from "@/utils/costo";
import { formatDate } from "@/utils/date";
import { TramiteDetalle } from "@/components/admin/tramite-detalle";
import { BloqueError } from "@/components/admin/bloque-error";
import { filtrarPorBusqueda, ordenarPorActualizacion } from "@/utils/tramites";
import { Aparecer } from "@/components/ui/aparecer";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Row } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonList } from "@/components/ui/skeleton-list";
import { Tabs } from "@/components/ui/tabs";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";

type Filtro = "todos" | "aceptados" | "rechazados";

function filtrarPorEstado(lista: TramiteApi[], filtro: Filtro) {
  if (filtro === "todos") return lista;
  if (filtro === "aceptados") return lista.filter((t) => t.publicado);
  return lista.filter((t) => !t.publicado);
}

const LARGO_MAXIMO_DEL_NOMBRE = 45;

function recortarNombre(nombre: string) {
  if (nombre.length <= LARGO_MAXIMO_DEL_NOMBRE) return nombre;
  const inicio = nombre.slice(0, LARGO_MAXIMO_DEL_NOMBRE).trimEnd();
  return `${inicio}…`;
}

function avisoDeRevision(nombre: string, aceptado: boolean) {
  const recortado = recortarNombre(nombre);
  if (aceptado) return `Aceptaste “${recortado}”. Ya aparece en el chat.`;
  return `Quitaste “${recortado}” del chat.`;
}

function textoVacio(busqueda: string, filtro: Filtro) {
  if (busqueda.trim()) return "No hay trámites que coincidan con la búsqueda.";
  if (filtro === "aceptados") return "No hay trámites aceptados.";
  if (filtro === "rechazados") return "No hay trámites rechazados.";
  return "Todavía no hay trámites propuestos por los empleados.";
}

// Aceptar y rechazar están en el detalle: la fila solo abre el trámite para revisarlo antes.
function FilaSolicitud({
  tramite,
  onPress,
  ultima,
}: {
  tramite: TramiteApi;
  onPress: () => void;
  ultima: boolean;
}) {
  const C = useColors();
  const detalle = [tramite.sector.nombre, tramite.encargado.nombre, formatearCosto(tramite.costo)].join(" · ");

  return (
    <Row style={{ paddingVertical: 14, borderBottomWidth: ultima ? 0 : 1 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${tramite.nombre}`}
        style={styles.linea}
      >
        <View style={styles.cuerpo}>
          <Text style={[Type.rowTitle, { color: C.ink }]} numberOfLines={2}>
            {tramite.nombre}
          </Text>
          <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
            {detalle}
          </Text>
          <View style={styles.etiquetas}>
            <Badge
              label={tramite.publicado ? "Aceptado" : "Rechazado"}
              tone={tramite.publicado ? "ok" : "bad"}
            />
            <Text style={[Type.meta, { color: C.ink3 }]}>{formatDate(tramite.updatedAt)}</Text>
          </View>
        </View>
        <Icon name="chevronRight" size={20} color={C.ink2} />
      </Pressable>
    </Row>
  );
}

export default function Solicitudes() {
  const push = useToast();
  const { tramites, cargando, error, recargar, cambiarPublicacion } = useTramites();

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [verId, setVerId] = useState<number | null>(null);
  const [versionDetalle, setVersionDetalle] = useState(0);
  const [trabajando, setTrabajando] = useState(false);

  const aceptados = tramites.filter((t) => t.publicado).length;

  const filtrados = useMemo(() => {
    let lista = tramites;
    lista = filtrarPorEstado(lista, filtro);
    lista = filtrarPorBusqueda(lista, busqueda);
    return ordenarPorActualizacion(lista);
  }, [tramites, filtro, busqueda]);

  const { page, totalPages, paginatedItems, setPage } = usePagination(filtrados, 8);

  function cambiarBusqueda(texto: string) {
    setBusqueda(texto);
    setPage(1);
  }

  function cambiarFiltro(nuevoFiltro: Filtro) {
    setFiltro(nuevoFiltro);
    setPage(1);
  }

  // Al decidir se cierra el detalle y el aviso nombra el trámite; si falla, el detalle queda abierto.
  async function revisar(t: { id: number; nombre: string }, aceptar: boolean) {
    setTrabajando(true);
    try {
      await cambiarPublicacion(t.id, aceptar);
      setVerId(null);
      push(avisoDeRevision(t.nombre, aceptar));
      setVersionDetalle((v) => v + 1);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo guardar la revisión."));
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Solicitudes"
        description="Revisá los trámites que proponen los empleados. Solo los aceptados aparecen en el chat."
      />

      {error !== "" && <BloqueError mensaje={error} onReintentar={recargar} />}

      <SearchInput
        value={busqueda}
        onChangeText={cambiarBusqueda}
        placeholder="Buscar por nombre, sector o encargado…"
        autoCapitalize="none"
      />

      <View style={{ marginTop: Spacing[3] }}>
        <Tabs
          items={[
            { id: "todos" as const, label: "Todos", count: tramites.length },
            { id: "aceptados" as const, label: "Aceptados", count: aceptados },
            { id: "rechazados" as const, label: "Rechazados", count: tramites.length - aceptados },
          ]}
          value={filtro}
          onChange={cambiarFiltro}
        />
      </View>

      <View style={{ marginTop: Spacing[3] }}>
        {cargando && <SkeletonList />}

        {!cargando &&
          paginatedItems.map((t: TramiteApi, i: number) => (
            <Aparecer key={t.id} indice={i}>
              <FilaSolicitud tramite={t} onPress={() => setVerId(t.id)} ultima={i === paginatedItems.length - 1} />
            </Aparecer>
          ))}

        {!cargando && !error && filtrados.length === 0 && (
          <EmptyState title="Sin trámites" detalle={textoVacio(busqueda, filtro)} />
        )}

        {!cargando && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
      </View>

      {verId !== null && (
        <TramiteDetalle
          tramiteId={verId}
          version={versionDetalle}
          puedeGestionar={false}
          trabajando={trabajando}
          onClose={() => setVerId(null)}
          onAceptar={(t) => revisar(t, true)}
          onRechazar={(t) => revisar(t, false)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  linea: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[4],
  },
  cuerpo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  etiquetas: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing[2],
    marginTop: 4,
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
