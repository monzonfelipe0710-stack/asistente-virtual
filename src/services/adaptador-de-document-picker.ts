import * as DocumentPicker from "expo-document-picker";

import { TIPOS_PERMITIDOS } from "@/constants/documentos";
import type { SelectorDeArchivos } from "@/services/selector-de-archivos";
import type { ArchivoConTamano } from "@/types/archivos";

export class AdaptadorDeDocumentPicker implements SelectorDeArchivos {
  async elegir(multiple: boolean): Promise<ArchivoConTamano[] | null> {
    const res = await DocumentPicker.getDocumentAsync({
      type: TIPOS_PERMITIDOS,
      multiple,
      copyToCacheDirectory: true,
    });
    if (res.canceled) return null;
    return res.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType ?? "application/octet-stream",
      size: asset.size ?? undefined,
    }));
  }
}
