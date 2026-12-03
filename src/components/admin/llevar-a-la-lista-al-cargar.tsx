import { useEffect } from "react";
import type { ViewInstance } from "react-native";

import { useVolverArriba } from "@/components/ui/screen";

export function LlevarALaListaAlCargar({
  cargando,
  pendienteRef,
  listaRef,
}: {
  cargando: boolean;
  pendienteRef: React.RefObject<boolean>;
  listaRef: React.RefObject<ViewInstance | null>;
}) {
  const volverArriba = useVolverArriba();

  useEffect(() => {
    if (cargando || !pendienteRef.current) return;
    pendienteRef.current = false;
    const id = setTimeout(() => volverArriba(listaRef.current), 50);
    return () => clearTimeout(id);
  }, [cargando, pendienteRef, listaRef, volverArriba]);

  return null;
}
