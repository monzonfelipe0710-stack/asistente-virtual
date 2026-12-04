import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Spacing, Type } from "@/constants/theme";
import { useSesionActual } from "@/hooks/use-sesion";
import { useColors } from "@/hooks/use-colors";
import { useTramites } from "@/hooks/use-tramites";
import { usePagination } from "@/hooks/use-pagination";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeDocumentos } from "@/services/composicion";
import type { TramiteApi, TramiteDatos, TramiteDetalleApi } from "@/types/api";
import type { Filtro } from "@/types/tramites";
import { armarMensajeGuardado, filtrarPorEstado, puedeGestionarTramite, textoVacio } from "@/utils/tramites-de-lista";
import { FilaTramite } from "@/components/admin/fila-de-tramite";
import { TramiteDetalle } from "@/components/admin/tramite-detalle";
import { TramiteFormModal, type ArchivoAdjunto } from "@/components/admin/tramite-form-modal";
import { BloqueError } from "@/components/admin/bloque-error";
import { filtrarPorBusqueda, ordenarPorActualizacion } from "@/utils/tramites";
import { Aparecer } from "@/components/ui/aparecer";
import { Btn } from "@/components/ui/btn";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonList } from "@/components/ui/skeleton-list";
import { Tabs } from "@/components/ui/tabs";
import { Text } from "@/components/ui/text";
import { Toggle } from "@/components/ui/toggle";
import { useToast } from "@/components/ui/toast";

async function subirArchivos(tramiteId: number, archivos: ArchivoAdjunto[]) {
  const fallidos: string[] = [];
  for (const archivo of archivos) {
    try {
      await apiDeDocumentos.subirDocumento(tramiteId, archivo);
    } catch {
      fallidos.push(archivo.name);
    }
  }
  return fallidos;
}

export default function Tramites() {
  const C = useColors();
  const push = useToast();
  const { user } = useSesionActual();
  const {
    tramites,
    sectores,
    puedeRegistrar,
    esSuperusuario,
    cargando,
    error,
    recargar,
    registrar,
    actualizar,
    eliminar,
  } = useTramites();

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [soloMios, setSoloMios] = useState(!esSuperusuario);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<TramiteDetalleApi | null>(null);
  const [verId, setVerId] = useState<number | null>(null);
  const [versionDetalle, setVersionDetalle] = useState(0);
  const [borrando, setBorrando] = useState<{ id: number; nombre: string } | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  const filtrados = useMemo(() => {
    let lista = tramites;
    if (soloMios && user) {
      lista = lista.filter((t) => String(t.encargado.id) === user.id);
    }
    lista = filtrarPorEstado(lista, filtro);
    lista = filtrarPorBusqueda(lista, busqueda);
    return ordenarPorActualizacion(lista);
  }, [tramites, soloMios, filtro, busqueda, user]);

  const { page, totalPages, paginatedItems, setPage } = usePagination(filtrados, 8);
  const aceptados = tramites.filter((t) => t.publicado).length;
  const tramiteVisto = tramites.find((t) => t.id === verId);
  const puedeGestionarVisto = puedeGestionarTramite(tramiteVisto, esSuperusuario, sectores);

  function cambiarBusqueda(texto: string) {
    setBusqueda(texto);
    setPage(1);
  }

  function cambiarFiltro(nuevoFiltro: Filtro) {
    setFiltro(nuevoFiltro);
    setPage(1);
  }

  function alternarSoloMios() {
    setSoloMios((v) => !v);
    setPage(1);
  }

  function abrirNuevo() {
    setEditando(null);
    setFormAbierto(true);
  }

  function cerrarFormulario() {
    setFormAbierto(false);
    setEditando(null);
  }

  async function guardar(datos: TramiteDatos, archivos: ArchivoAdjunto[]) {
    let tramiteId: number;
    if (editando) {
      await actualizar(editando.id, datos);
      tramiteId = editando.id;
    } else {
      const creado = await registrar(datos);
      tramiteId = creado.id;
    }

    const fallidos = await subirArchivos(tramiteId, archivos);

    const accion = editando ? "Trámite actualizado" : "Trámite creado";
    push(armarMensajeGuardado(accion, archivos, fallidos));
    cerrarFormulario();
    setVersionDetalle((v) => v + 1);
  }

  async function confirmarBorrado() {
    const objetivo = borrando;
    setBorrando(null);
    if (!objetivo) return;
    setTrabajando(true);
    try {
      await eliminar(objetivo.id);
      push("Trámite eliminado");
      setVerId(null);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo eliminar el trámite."));
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Trámites"
        description="Creá y editá los trámites de tu sector. El Administrador los acepta y solo los aceptados aparecen en el chat."
      >
        {puedeRegistrar && <Btn label="Registrar ingreso" icon="plus" onPress={abrirNuevo} disabled={cargando} />}
      </PageHeader>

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
            { id: "sinAceptar" as const, label: "Sin aceptar", count: tramites.length - aceptados },
          ]}
          value={filtro}
          onChange={cambiarFiltro}
        />
      </View>

      <View style={styles.barra}>
        <Text style={[Type.meta, { color: C.ink2, flex: 1 }]}>{filtrados.length} trámites</Text>
        {!esSuperusuario && (
          <Pressable
            onPress={alternarSoloMios}
            accessibilityRole="switch"
            accessibilityState={{ checked: soloMios }}
            style={styles.soloMios}
          >
            <Text style={[Type.meta, { color: C.ink2 }]}>Solo míos</Text>
            <Toggle value={soloMios} />
          </Pressable>
        )}
      </View>

      <View>
        {cargando && <SkeletonList />}

        {!cargando &&
          paginatedItems.map((t: TramiteApi, i: number) => (
            <Aparecer key={t.id} indice={i}>
              <FilaTramite
                tramite={t}
                soloMios={soloMios}
                onPress={() => setVerId(t.id)}
                ultima={i === paginatedItems.length - 1}
              />
            </Aparecer>
          ))}

        {!cargando && !error && filtrados.length === 0 && (
          <EmptyState title="Sin trámites" detalle={textoVacio(busqueda, filtro)} />
        )}

        {!cargando && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
      </View>

      {verId !== null && !formAbierto && borrando === null && (
        <TramiteDetalle
          tramiteId={verId}
          version={versionDetalle}
          puedeGestionar={puedeGestionarVisto}
          sectoresPropios={esSuperusuario ? [] : sectores.map((s) => s.id)}
          trabajando={trabajando}
          onClose={() => setVerId(null)}
          onEditar={(t) => {
            setEditando(t);
            setFormAbierto(true);
          }}
          onEliminar={(t) => setBorrando({ id: t.id, nombre: t.nombre })}
        />
      )}

      {formAbierto && (
        <TramiteFormModal
          tramite={editando}
          sectores={sectores}
          onClose={cerrarFormulario}
          onSave={guardar}
        />
      )}

      <Modal
        open={borrando !== null}
        title="Eliminar trámite"
        onClose={() => setBorrando(null)}
        footer={[
          <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={() => setBorrando(null)} />,
          <Btn key="eliminar" label="Eliminar" variant="dangerFill" onPress={confirmarBorrado} />,
        ]}
      >
        <Text style={[Type.body, { color: C.ink2 }]}>
          ¿Seguro que querés eliminar este trámite? Se borran también sus documentos y no se puede deshacer.
        </Text>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    marginTop: Spacing[3],
  },
  soloMios: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
