import { useCallback, useState } from "react";

import { apiDeDocumentos } from "@/services/composicion";
import type { LectorDeDocumentos } from "@/services/lector-de-documentos";
import type { DocumentoApi } from "@/types/api";

export function useDocumentosDeTramite(tramiteId: number, lector: LectorDeDocumentos = apiDeDocumentos) {
  const [documentos, setDocumentos] = useState<DocumentoApi[]>([]);

  const cargarDocumentos = useCallback(async () => {
    setDocumentos(await lector.pedirDocumentos(tramiteId));
  }, [lector, tramiteId]);

  return {
    documentos,
    fijarDocumentos: setDocumentos,
    cargarDocumentos,
    lector,
  };
}
