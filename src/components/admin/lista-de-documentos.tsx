import { StyleSheet, View } from "react-native";

import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { FORMAS_DE_AGREGAR, type FormaDeAgregar } from "@/constants/formas-de-agregar";
import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { DocumentoApi } from "@/types/api";
import type { ArchivoConTamano } from "@/types/archivos";
import { formatDate } from "@/utils/date";
import { descripcionDe, tamanoDeArchivo } from "@/utils/documentos";

export function ListaDeDocumentos({
  documentos,
  puedeGestionar,
  formaDeAgregar,
  onCambiarForma,
  nombreDocumento,
  onCambiarNombre,
  archivo,
  urlEnlace,
  onCambiarUrl,
  subiendo,
  onElegirArchivo,
  onSubir,
  onAgregarEnlace,
  onDescargar,
  onEditar,
  onEliminar,
}: {
  documentos: DocumentoApi[];
  puedeGestionar: boolean;
  formaDeAgregar: FormaDeAgregar;
  onCambiarForma: (forma: FormaDeAgregar) => void;
  nombreDocumento: string;
  onCambiarNombre: (nombre: string) => void;
  archivo: ArchivoConTamano | null;
  urlEnlace: string;
  onCambiarUrl: (url: string) => void;
  subiendo: boolean;
  onElegirArchivo: () => void;
  onSubir: () => void;
  onAgregarEnlace: () => void;
  onDescargar: (doc: DocumentoApi) => void;
  onEditar: (doc: DocumentoApi) => void;
  onEliminar: (doc: DocumentoApi) => void;
}) {
  const C = useColors();
  const tamanoDelArchivo = tamanoDeArchivo(archivo);

  return (
    <>
      <Text style={[Type.label, { color: C.ink }]}>Documentos ({documentos.length})</Text>
      {puedeGestionar && (
        <View style={[styles.caja, { borderColor: C.border }]}>
          <Segmented value={formaDeAgregar} options={FORMAS_DE_AGREGAR} onChange={onCambiarForma} />
          <Field label={formaDeAgregar === "Enlace" ? "Nombre" : "Nombre (opcional)"}>
            <Input
              value={nombreDocumento}
              onChangeText={onCambiarNombre}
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
                  onPress={onElegirArchivo}
                />
              </Field>
              {tamanoDelArchivo !== "" && (
                <Text style={[Type.meta, { color: C.ink3 }]}>{tamanoDelArchivo}</Text>
              )}
              <Btn label={subiendo ? "Subiendo…" : "Subir"} size="md" onPress={onSubir} loading={subiendo} />
            </>
          ) : (
            <>
              <Field label="Dirección" hint="Una página de otra web, por ejemplo un formulario oficial">
                <Input
                  value={urlEnlace}
                  onChangeText={onCambiarUrl}
                  placeholder="https://"
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </Field>
              <Btn label="Agregar enlace" size="md" onPress={onAgregarEnlace} loading={subiendo} />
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
              onPress={() => onDescargar(doc)}
            />
            {puedeGestionar && (
              <Btn label="Editar" variant="ghost" size="md" onPress={() => onEditar(doc)} />
            )}
            {puedeGestionar && (
              <Btn label="Eliminar" variant="danger" size="md" onPress={() => onEliminar(doc)} />
            )}
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  caja: {
    gap: Spacing[2],
    padding: Spacing[3],
    borderWidth: 1,
    borderRadius: Radius.lg,
  },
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
