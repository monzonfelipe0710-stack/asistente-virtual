import { useRouter } from "expo-router";

import { Btn } from "@/componentes/ui/Btn";
import { PantallaAviso } from "@/componentes/ui/PantallaAviso";

export default function NoEncontrada() {
  const router = useRouter();

  return (
    <PantallaAviso
      icono="alert"
      titulo="Pantalla no encontrada"
      texto="La dirección que abriste no existe en ChatAP."
    >
      <Btn label="Volver al asistente" onPress={() => router.replace("/")} />
    </PantallaAviso>
  );
}
