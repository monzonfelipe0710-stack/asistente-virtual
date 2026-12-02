import * as DocumentPicker from "expo-document-picker";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, StyleSheet, View } from "react-native";

import { Radius, Spacing, Type, useColors } from "@/tema/theme";
import {
  actualizarDocumento,
  crearEnlace,
  eliminarDocumento,
  mensajeDeError,
  pedirDocumentos,
  pedirTramite,
  pedirUrlDeDescarga,
  subirDocumento,
  type ArchivoElegido,
  type DocumentoApi,
  type MesaApi,
  type TramiteDetalleApi,
} from "@/servicios/backend";
import { formatDate } from "@/utilidades/date";
import { formatFileSize } from "@/utilidades/file";
import { Badge } from "@/componentes/ui/Badge";
import { Btn } from "@/componentes/ui/Btn";
import { Field } from "@/componentes/ui/Field";
import { Input } from "@/componentes/ui/Input";
import { KeyValue } from "@/componentes/ui/KeyValue";
import { Modal } from "@/componentes/ui/Modal";
import { Segmented } from "@/componentes/ui/Segmented";
import { Text } from "@/componentes/ui/Text";
import { useToast } from "@/componentes/ui/Toast";
import { EditarMesaModal } from "./EditarMesaModal";

const MAX_ARCHIVO = 10 * 1024 * 1024;
const TIPOS_PERMITIDOS = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const EXTENSIONES_PERMITIDAS = ["pdf", "docx"];
// Más o menos lo que entra en 2 líneas del título: si es más largo, se repite completo en el contenido.
const LARGO_DEL_TITULO = 45;

export function formatearCosto(costo: string | null, vacio = "—") {
  if (costo == null || costo === "") return vacio;
  const n = Number(costo);
  if (!Number.isFinite(n)) return vacio;
  return `$ ${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
}

type ArchivoSeleccionado = ArchivoElegido & { size?: number };

function extensionDe(nombre: string) {
  const partes = nombre.split(".");
  if (partes.length <= 1) return "";
  const ultimaParte = partes[partes.length - 1];
  return ultimaParte.toLowerCase();
}

const FORMAS_DE_AGREGAR = ["Archivo", "Enlace"] as const;
type FormaDeAgregar = (typeof FORMAS_DE_AGREGAR)[number];

function esUrlWeb(valor: string) {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    return false;
  }
  const esHttp = url.protocol === "http:" || url.protocol === "https:";
  if (!esHttp) return false;
  return url.hostname.length > 0;
}

function sitioDe(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function descripcionDe(doc: DocumentoApi) {
  if (doc.urlExterna) return `Enlace · ${sitioDe(doc.urlExterna)}`;
  const extension = extensionDe(doc.nombre);
  if (extension === "") return "Archivo";
  return extension.toUpperCase();
}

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

function tamanoDeArchivo(archivo: ArchivoSeleccionado | null) {
  if (!archivo) return "";
  if (!archivo.size) return "";
  return formatFileSize(archivo.size);
}

async function pedirArchivo(): Promise<ArchivoSeleccionado | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: TIPOS_PERMITIDOS, copyToCacheDirectory: true });
  if (res.canceled) return null;
  const elegido = res.assets[0];
  return {
    uri: elegido.uri,
    name: elegido.name,
    mimeType: elegido.mimeType ?? "application/octet-stream",
    size: elegido.size ?? undefined,
  };
}

function mensajeDeArchivoInvalido(archivo: ArchivoSeleccionado) {
  if (!EXTENSIONES_PERMITIDAS.includes(extensionDe(archivo.name))) {
    return "Solo se permiten archivos PDF o DOCX";
  }
  if (archivo.size != null && archivo.size > MAX_ARCHIVO) {
    return "El archivo supera los 10 MB";
  }
  return null;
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
  const [documentos, setDocumentos] = useState<DocumentoApi[]>([]);
  const [error, setError] = useState("");
  const [archivo, setArchivo] = useState<ArchivoSeleccionado | null>(null);
  const [nombreDocumento, setNombreDocumento] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [borrandoDocumento, setBorrandoDocumento] = useState<DocumentoApi | null>(null);
  const [formaDeAgregar, setFormaDeAgregar] = useState<FormaDeAgregar>("Archivo");
  const [urlEnlace, setUrlEnlace] = useState("");
  const [editando, setEditando] = useState<DocumentoApi | null>(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [urlEditada, setUrlEditada] = useState("");
  const [archivoNuevo, setArchivoNuevo] = useState<ArchivoSeleccionado | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [editandoMesa, setEditandoMesa] = useState<MesaApi | null>(null);

  const cargarDocumentos = useCallback(async () => {
    setDocumentos(await pedirDocumentos(tramiteId));
  }, [tramiteId]);

  useEffect(() => {
    let activo = true;
    Promise.all([pedirTramite(tramiteId), pedirDocumentos(tramiteId)])
      .then(([tramiteCargado, documentosCargados]) => {
        if (!activo) return;
        setError("");
        setTramite(tramiteCargado);
        setDocumentos(documentosCargados);
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se encontró el trámite."));
      });
    return () => {
      activo = false;
    };
  }, [tramiteId, version]);

  async function elegirArchivo() {
    try {
      const elegido = await pedirArchivo();
      if (elegido) setArchivo(elegido);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo abrir el selector de archivos."));
    }
  }

  async function agregarEnlace() {
    const nombre = nombreDocumento.trim();
    const url = urlEnlace.trim();
    if (!nombre) {
      push("Un enlace necesita un nombre");
      return;
    }
    if (!esUrlWeb(url)) {
      push("La dirección tiene que empezar con http:// o https://");
      return;
    }
    setSubiendo(true);
    try {
      await crearEnlace(tramiteId, nombre, url);
      push("Enlace agregado");
      setNombreDocumento("");
      setUrlEnlace("");
      await cargarDocumentos();
    } catch (e) {
      push(mensajeDeError(e, "No se pudo agregar el enlace."));
    } finally {
      setSubiendo(false);
    }
  }

  function abrirEdicion(doc: DocumentoApi) {
    setEditando(doc);
    setNombreEditado(doc.nombre);
    setUrlEditada(doc.urlExterna ?? "");
    setArchivoNuevo(null);
  }

  async function elegirArchivoNuevo() {
    try {
      const elegido = await pedirArchivo();
      if (elegido) setArchivoNuevo(elegido);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo abrir el selector de archivos."));
    }
  }

  async function guardarEdicion() {
    const doc = editando;
    if (!doc) return;
    const nombre = nombreEditado.trim();
    const url = urlEditada.trim();
    if (!nombre) {
      push("El nombre no puede quedar vacío");
      return;
    }
    if (doc.urlExterna && !esUrlWeb(url)) {
      push("La dirección tiene que empezar con http:// o https://");
      return;
    }
    if (archivoNuevo) {
      const mensajeInvalido = mensajeDeArchivoInvalido(archivoNuevo);
      if (mensajeInvalido) {
        push(mensajeInvalido);
        return;
      }
    }
    const cambios: { nombre?: string; urlExterna?: string; archivo?: ArchivoSeleccionado } = {};
    if (nombre !== doc.nombre) {
      cambios.nombre = nombre;
    }
    if (doc.urlExterna && url !== doc.urlExterna) {
      cambios.urlExterna = url;
    }
    if (archivoNuevo) {
      cambios.archivo = archivoNuevo;
    }
    const noHayCambios = cambios.nombre === undefined && cambios.urlExterna === undefined && !cambios.archivo;
    if (noHayCambios) {
      setEditando(null);
      return;
    }
    setGuardando(true);
    try {
      const actualizado = await actualizarDocumento(tramiteId, doc.id, cambios);
      setDocumentos((lista) =>
        lista.map((documento) => {
          if (documento.id === doc.id) return actualizado;
          return documento;
        })
      );
      push(cambios.archivo ? "Archivo reemplazado" : "Documento actualizado");
      setEditando(null);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo guardar el documento."));
    } finally {
      setGuardando(false);
    }
  }

  async function subir() {
    if (!archivo) {
      push("Elegí un archivo PDF o DOCX");
      return;
    }
    const mensajeInvalido = mensajeDeArchivoInvalido(archivo);
    if (mensajeInvalido) {
      push(mensajeInvalido);
      return;
    }
    setSubiendo(true);
    let nombre: string | undefined = nombreDocumento.trim();
    if (nombre === "") {
      nombre = undefined;
    }
    try {
      await subirDocumento(tramiteId, archivo, nombre);
      push("Documento subido");
      setArchivo(null);
      setNombreDocumento("");
      await cargarDocumentos();
    } catch (e) {
      push(mensajeDeError(e, "No se pudo subir el documento."));
    } finally {
      setSubiendo(false);
    }
  }

  async function descargar(doc: DocumentoApi) {
    try {
      const { url } = await pedirUrlDeDescarga(tramiteId, doc.id);
      if (url) await Linking.openURL(url);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo descargar el documento."));
    }
  }

  async function confirmarBorradoDocumento() {
    const doc = borrandoDocumento;
    setBorrandoDocumento(null);
    if (!doc) return;
    try {
      await eliminarDocumento(tramiteId, doc.id);
      push("Documento eliminado");
      setDocumentos((lista) => lista.filter((d) => d.id !== doc.id));
    } catch (e) {
      push(mensajeDeError(e, "No se pudo eliminar el documento."));
    }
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

  const tamanoDelArchivo = tamanoDeArchivo(archivo);
  const tamanoDelArchivoNuevo = tamanoDeArchivo(archivoNuevo);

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

            <Text style={[Type.label, { color: C.ink }]}>Documentos ({documentos.length})</Text>
            {puedeGestionar && (
              <View style={[styles.caja, { borderColor: C.border }]}>
                <Segmented value={formaDeAgregar} options={FORMAS_DE_AGREGAR} onChange={setFormaDeAgregar} />
                <Field label={formaDeAgregar === "Enlace" ? "Nombre" : "Nombre (opcional)"}>
                  <Input
                    value={nombreDocumento}
                    onChangeText={setNombreDocumento}
                    placeholder="Ej: Formulario oficial"
                  />
                </Field>
                {formaDeAgregar === "Archivo" ? (
                  <>
                    <Field label="Archivo (PDF/DOCX, hasta 10 MB)">
                      <Btn
                        label={archivo ? archivo.name : "Elegir archivo"}
                        variant="secondary"
                        size="md"
                        icon="paperclip"
                        onPress={elegirArchivo}
                      />
                    </Field>
                    {tamanoDelArchivo !== "" && (
                      <Text style={[Type.meta, { color: C.ink3 }]}>{tamanoDelArchivo}</Text>
                    )}
                    <Btn label={subiendo ? "Subiendo…" : "Subir"} size="md" onPress={subir} loading={subiendo} />
                  </>
                ) : (
                  <>
                    <Field label="Dirección" hint="Una página de otra web, por ejemplo un formulario oficial">
                      <Input
                        value={urlEnlace}
                        onChangeText={setUrlEnlace}
                        placeholder="https://"
                        keyboardType="url"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    </Field>
                    <Btn label="Agregar enlace" size="md" onPress={agregarEnlace} loading={subiendo} />
                  </>
                )}
              </View>
            )}
            {documentos.length === 0 && (
              <Text style={[Type.meta, { color: C.ink2 }]}>Todavía no hay documentos.</Text>
            )}
            {documentos.map((doc) => (
              <View key={doc.id} style={[styles.documento, { borderBottomColor: C.border }]}>
                <View style={styles.datosDelDocumento}>
                  <Text style={[Type.body, { color: C.ink }]} numberOfLines={1}>
                    {doc.nombre}
                  </Text>
                  <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
                    {descripcionDe(doc)} · {formatDate(doc.createdAt)}
                  </Text>
                </View>
                <View style={styles.acciones}>
                  <Btn
                    label={doc.urlExterna ? "Abrir" : "Descargar"}
                    variant="ghost"
                    size="md"
                    onPress={() => descargar(doc)}
                  />
                  {puedeGestionar && (
                    <Btn label="Editar" variant="ghost" size="md" onPress={() => abrirEdicion(doc)} />
                  )}
                  {puedeGestionar && (
                    <Btn label="Eliminar" variant="danger" size="md" onPress={() => setBorrandoDocumento(doc)} />
                  )}
                </View>
              </View>
            ))}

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

      <Modal
        open={editando !== null}
        title="Editar documento"
        onClose={() => setEditando(null)}
        footer={[
          <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={() => setEditando(null)} />,
          <Btn key="guardar" label="Guardar" onPress={guardarEdicion} loading={guardando} />,
        ]}
      >
        <Field label="Nombre">
          <Input value={nombreEditado} onChangeText={setNombreEditado} placeholder="Ej: Formulario oficial" />
        </Field>
        {editando?.urlExterna ? (
          <Field label="Dirección">
            <Input
              value={urlEditada}
              onChangeText={setUrlEditada}
              placeholder="https://"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Field>
        ) : (
          <Field label="Reemplazar archivo (opcional)" hint="PDF o DOCX, hasta 10 MB. Reemplaza al actual.">
            <Btn
              label={archivoNuevo ? archivoNuevo.name : "Elegir archivo nuevo"}
              variant="secondary"
              size="md"
              icon="paperclip"
              onPress={elegirArchivoNuevo}
            />
          </Field>
        )}
        {tamanoDelArchivoNuevo !== "" && (
          <Text style={[Type.meta, { color: C.ink3 }]}>{tamanoDelArchivoNuevo}</Text>
        )}
      </Modal>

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
  acciones: {
    flexDirection: "row",
    gap: Spacing[1],
  },
});
