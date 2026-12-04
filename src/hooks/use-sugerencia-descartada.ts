import { useEffect, useState } from "react";

import { CLAVE_SUGERENCIA_DE_INGRESO } from "@/constants/claves-de-almacenamiento";
import type { Almacenamiento } from "@/services/almacenamiento";
import { almacenamiento as almacenamientoPorDefecto } from "@/services/storage";

export function useSugerenciaDescartada(almacenamiento: Almacenamiento = almacenamientoPorDefecto) {
  const [descartada, setDescartada] = useState<boolean | null>(null);

  useEffect(() => {
    almacenamiento.leer<boolean>(CLAVE_SUGERENCIA_DE_INGRESO, false).then(setDescartada);
  }, [almacenamiento]);

  function descartar() {
    setDescartada(true);
    almacenamiento.escribir(CLAVE_SUGERENCIA_DE_INGRESO, true);
  }

  return { descartada, descartar };
}
