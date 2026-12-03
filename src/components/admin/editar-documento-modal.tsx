import { Btn } from "@/components/ui/btn";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type { DocumentoApi } from "@/types/api";
import type { ArchivoConTamano } from "@/types/archivos";
import { tamanoDeArchivo } from "@/utils/documentos";

export function EditarDocumentoModal({
  editando,
  nombreEditado,
  onCambiarNombre,
  urlEditada,
  onCambiarUrl,
  archivoNuevo,
  guardando,
  onElegirArchivoNuevo,
  onCerrar,
  onGuardar,
}: {
  editando: DocumentoApi | null;
  nombreEditado: string;
  onCambiarNombre: (nombre: string) => void;
  urlEditada: string;
  onCambiarUrl: (url: string) => void;
  archivoNuevo: ArchivoConTamano | null;
  guardando: boolean;
  onElegirArchivoNuevo: () => void;
  onCerrar: () => void;
  onGuardar: () => void;
}) {
  const C = useColors();
  const tamanoDelArchivoNuevo = tamanoDeArchivo(archivoNuevo);

  return (
    <Modal
      open={editando !== null}
      title="Editar documento"
      onClose={onCerrar}
      footer={[
        <Btn key="cancelar" label="Cancelar" variant="secondary" onPress={onCerrar} />,
        <Btn key="guardar" label="Guardar" onPress={onGuardar} loading={guardando} />,
      ]}
    >
      <Field label="Nombre">
        <Input value={nombreEditado} onChangeText={onCambiarNombre} placeholder="Ej: Formulario oficial" />
      </Field>
      {editando?.urlExterna ? (
        <Field label="Dirección">
          <Input
            value={urlEditada}
            onChangeText={onCambiarUrl}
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
            onPress={onElegirArchivoNuevo}
          />
        </Field>
      )}
      {tamanoDelArchivoNuevo !== "" && (
        <Text style={[Type.meta, { color: C.ink3 }]}>{tamanoDelArchivoNuevo}</Text>
      )}
    </Modal>
  );
}
