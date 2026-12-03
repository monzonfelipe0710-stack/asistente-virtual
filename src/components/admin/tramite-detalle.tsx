import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { useAltaDeDocumentos } from "@/hooks/use-alta-de-documentos";
import { useBorradoDeDocumentos } from "@/hooks/use-borrado-de-documentos";
import { useDescargaDeDocumentos } from "@/hooks/use-descarga-de-documentos";
import { useDocumentosDeTramite } from "@/hooks/use-documentos-de-tramite";
import { useEdicionDeDocumentos } from "@/hooks/use-edicion-de-documentos";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeTramites } from "@/services/composicion";
import type { DocumentoApi, MesaApi, TramiteDetalleApi } from "@/types/api";
import { formatearCosto } from "@/utils/costo";
import { formatDate } from "@/utils/date";
import { Badge } from "@/components/ui/badge";
import { Btn } from "@/components/ui/btn";
import { KeyValue } from "@/components/ui/key-value";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { EditarDocumentoModal } from "./editar-documento-modal";
import { EditarMesaModal } from "./editar-mesa-modal";
import { ListaDeDocumentos } from "./lista-de-documentos";

// Más o menos lo que entra en 2 líneas del título: si es más largo, se repite completo en el contenido.
const LARGO_DEL_TITULO = 45;

function detalleDeRequisito(requisito: TramiteDetalleApi["requisitos"][number]) {
  let texto = "Sin indicación de dónde conseguirlo";
  if (requisito.dondeSeConsigue) {
    texto = `Dónde: ${requisito.dondeSeConsigue}`;
  }
  const tieneCosto = requisito.costo !== null && requisito.costo !== "";
  if (tieneCosto) {
    texto = `${texto} · Costo: ${formatearCosto(requisito.costo)}`;
  }
  return texto;
}

function contactoDeMesa(mesa: MesaApi | null) {
  if (!mesa) return "";
  const datos: string[] = [];
  if (mesa.horario) datos.push(mesa.horario);
  if (mesa.telefono) datos.push(mesa.telefono);
  if (mesa.email) datos.push(mesa.email);
  return datos.join(" · ");
}

export function TramiteDetalle({
  tramiteId,
  version,
  puedeGestionar,
  sectoresPropios = [],
  trabajando,
  onClose,
  onEditar,
  onEliminar,
  onAceptar,
  onRechazar,
}: {
  tramiteId: number;
  version: number;
  puedeGestionar: boolean;
  // Sectores del Empleado: puede editar horario, teléfono y correo de las mesas de esos sectores.
  sectoresPropios?: number[];
  trabajando: boolean;
  onClose: () => void;
  onEditar?: (tramite: TramiteDetalleApi) => void;
  onEliminar?: (tramite: TramiteDetalleApi) => void;
  onAceptar?: (tramite: TramiteDetalleApi) => void;
  onRechazar?: (tramite: TramiteDetalleApi) => void;
}) {
  const C = useColors();
  const push = useToast();

  const [tramite, setTramite] = useState<TramiteDetalleApi | null>(null);
  const { documentos, fijarDocumentos, cargarDocumentos, lector } = useDocumentosDeTramite(tramiteId);
  const {
    archivo,
    nombreDocumento,
    fijarNombreDocumento,
    subiendo,
    formaDeAgregar,
    fijarFormaDeAgregar,
    urlEnlace,
    fijarUrlEnlace,
    elegirArchivo,
    agregarEnlace,
    subir,
  } = useAltaDeDocumentos(tramiteId, push, cargarDocumentos);
  const {
    editando,
    nombreEditado,
    fijarNombreEditado,
    urlEditada,
    fijarUrlEditada,
    archivoNuevo,
    guardando,
    elegirArchivoNuevo,
    abrirEdicion,
    cerrarEdicion,
    guardarEdicion,
  } = useEdicionDeDocumentos(tramiteId, push, fijarDocumentos);
  const { descargar } = useDescargaDeDocumentos(tramiteId, push);
  const { borrar } = useBorradoDeDocumentos(tramiteId, push, fijarDocumentos);
  const [error, setError] = useState("");
  const [borrandoDocumento, setBorrandoDocumento] = useState<DocumentoApi | null>(null);
  const [editandoMesa, setEditandoMesa] = useState<MesaApi | null>(null);

  useEffect(() => {
    let activo = true;
    Promise.all([apiDeTramites.pedirTramite(tramiteId), lector.pedirDocumentos(tramiteId)])
      .then(([tramiteCargado, documentosCargados]) => {
        if (!activo) return;
        setError("");
        setTramite(tramiteCargado);
        fijarDocumentos(documentosCargados);
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se encontró el trámite."));
      });
    return () => {
      activo = false;
    };
  }, [tramiteId, version, fijarDocumentos, lector]);

  async function confirmarBorradoDocumento() {
    const doc = borrandoDocumento;
    setBorrandoDocumento(null);
    if (!doc) return;
    await borrar(doc);
  }

  // Las generales y las de otros sectores no se ofrecen. Las compartidas con otro sector el server
  // las rechaza con 404, y el formulario lo explica.
  function puedeEditarMesa(mesa: MesaApi | null): mesa is MesaApi {
    if (mesa === null) return false;
    if (mesa.esGeneral) return false;
    if (mesa.sectorId === null) return false;
    return sectoresPropios.includes(mesa.sectorId);
  }

  function alGuardarMesa(actualizada: MesaApi) {
    setTramite((anterior) => {
      if (!anterior) return anterior;
      const mesas = anterior.mesas.map((item) => {
        if (item.mesaId !== actualizada.id) return item;
        return { ...item, mesa: { ...item.mesa, ...actualizada } };
      });
      return { ...anterior, mesas };
    });
    setEditandoMesa(null);
    push("Mesa actualizada. El chat ya usa los datos nuevos.");
  }

  function armarPie() {
    if (puedeGestionar && tramite) {
      return <Btn label="Editar" onPress={() => onEditar?.(tramite)} disabled={trabajando} />;
    }
    // Solo la acción que corresponde al estado: aceptar uno nuevo, o quitar del chat uno aceptado.
    if (tramite && onAceptar && onRechazar) {
      if (tramite.publicado) {
        return (
          <View style={styles.pie}>
            <Text style={[Type.meta, { color: C.ink2, textAlign: "center" }]}>Este trámite ya aparece en el chat.</Text>
            <Btn label="Quitar del chat" variant="danger" onPress={() => onRechazar(tramite)} disabled={trabajando} />
          </View>
        );
      }
      return <Btn label="Aceptar" onPress={() => onAceptar(tramite)} disabled={trabajando} />;
    }
    return <Btn label="Cerrar" variant="secondary" onPress={onClose} />;
  }

  return (
    <>
      <Modal
        open={borrandoDocumento === null && editando === null && editandoMesa === null}
        title={tramite?.nombre ?? "Trámite"}
        lineasDelTitulo={2}
        onClose={onClose}
        footer={armarPie()}
      >
        {tramite === null && error === "" && <ActivityIndicator color={C.accent} />}
        {error !== "" && <Text style={[Type.meta, { color: C.danger }]}>{error}</Text>}

        {tramite !== null && (
          <>
            {tramite.nombre.length > LARGO_DEL_TITULO && (
              <Text style={[Type.bodyStrong, { color: C.ink }]}>{tramite.nombre}</Text>
            )}
            <View style={styles.etiquetas}>
              <Badge label={tramite.publicado ? "Aceptado" : "Sin aceptar"} tone={tramite.publicado ? "ok" : "muted"} />
              <Badge label={tramite.sector.nombre} tone="brand" />
            </View>
            <Text style={[Type.body, { color: C.ink2 }]}>{tramite.descripcion}</Text>

            <Text style={[Type.label, { color: C.ink }]}>Información</Text>
            <View>
              <KeyValue label="Encargado" value={tramite.encargado.nombre} />
              <KeyValue label="Sector" value={tramite.sector.nombre} />
              <KeyValue label="Costo" value={formatearCosto(tramite.costo, "Sin costo")} />
              <KeyValue label="Creado" value={formatDate(tramite.createdAt)} />
              <KeyValue label="Actualizado" value={formatDate(tramite.updatedAt)} last />
            </View>

            <Text style={[Type.label, { color: C.ink }]}>Requisitos</Text>
            {tramite.requisitos.length === 0 && (
              <Text style={[Type.meta, { color: C.ink2 }]}>Sin requisitos cargados.</Text>
            )}
            {tramite.requisitos.map((r) => (
              <View key={r.id} style={[styles.caja, { borderColor: C.border, backgroundColor: C.surface }]}>
                <Text style={[Type.body, { color: C.ink }]}>{r.descripcion}</Text>
                <Text style={[Type.meta, { color: C.ink2 }]}>{detalleDeRequisito(r)}</Text>
              </View>
            ))}

            <Text style={[Type.label, { color: C.ink }]}>Mesas de entrada</Text>
            {tramite.mesas.length === 0 ? (
              <Text style={[Type.meta, { color: C.ink2 }]}>Sin mesas asignadas.</Text>
            ) : (
              tramite.mesas.map((m) => {
                const mesa = m.mesa;
                const contacto = contactoDeMesa(mesa);
                return (
                  <View key={m.mesaId} style={[styles.documento, { borderBottomColor: C.border }]}>
                    <View style={styles.datosDelDocumento}>
                      <Text style={[Type.body, { color: C.ink }]}>{mesa?.nombre ?? `Mesa #${m.mesaId}`}</Text>
                      {contacto !== "" && <Text style={[Type.meta, { color: C.ink2 }]}>{contacto}</Text>}
                    </View>
                    {puedeEditarMesa(mesa) && (
                      <Btn label="Editar" variant="ghost" size="md" onPress={() => setEditandoMesa(mesa)} />
                    )}
                  </View>
                );
              })
            )}

            <ListaDeDocumentos
              documentos={documentos}
              puedeGestionar={puedeGestionar}
              formaDeAgregar={formaDeAgregar}
              onCambiarForma={fijarFormaDeAgregar}
              nombreDocumento={nombreDocumento}
              onCambiarNombre={fijarNombreDocumento}
              archivo={archivo}
              urlEnlace={urlEnlace}
              onCambiarUrl={fijarUrlEnlace}
              subiendo={subiendo}
              onElegirArchivo={elegirArchivo}
              onSubir={subir}
              onAgregarEnlace={agregarEnlace}
              onDescargar={descargar}
              onEditar={abrirEdicion}
              onEliminar={setBorrandoDocumento}
            />

            {puedeGestionar && onEliminar && (
              <Btn
                label="Eliminar trámite"
                variant="danger"
                size="md"
                onPress={() => onEliminar(tramite)}
                disabled={trabajando}
              />
            )}
          </>
        )}
      </Modal>

      <EditarDocumentoModal
        editando={editando}
        nombreEditado={nombreEditado}
        onCambiarNombre={fijarNombreEditado}
        urlEditada={urlEditada}
        onCambiarUrl={fijarUrlEditada}
        archivoNuevo={archivoNuevo}
        guardando={guardando}
        onElegirArchivoNuevo={elegirArchivoNuevo}
        onCerrar={cerrarEdicion}
        onGuardar={guardarEdicion}
      />

      {editandoMesa && (
        <EditarMesaModal mesa={editandoMesa} onClose={() => setEditandoMesa(null)} onGuardada={alGuardarMesa} />
      )}

      <Modal
        open={borrandoDocumento !== null}
        title="Eliminar documento"
        onClose={() => setBorrandoDocumento(null)}
        footer={[
          <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={() => setBorrandoDocumento(null)} />,
          <Btn key="eliminar" label="Eliminar" variant="dangerFill" onPress={confirmarBorradoDocumento} />,
        ]}
      >
        <Text style={[Type.body, { color: C.ink2 }]}>
          ¿Seguro que querés eliminar “{borrandoDocumento?.nombre}”?
        </Text>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pie: {
    gap: Spacing[2],
  },
  etiquetas: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing[2],
  },
  caja: {
    gap: Spacing[2],
    padding: Spacing[3],
    borderWidth: 1,
    borderRadius: Radius.lg,
  },
  // Si las acciones no entran al lado del nombre, bajan a otra línea.
  documento: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: Spacing[3],
    paddingVertical: Spacing[2],
    borderBottomWidth: 1,
  },
  datosDelDocumento: {
    flexGrow: 1,
    flexBasis: 160,
    minWidth: 0,
  },
});
