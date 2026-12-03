import { Platform } from "react-native";

import { AdaptadorDeHaptics } from "./adaptador-de-haptics";
import { AjustesDeAccesibilidad } from "./ajustes-de-accesibilidad";
import { ServicioDeVibracion } from "./servicio-de-vibracion";

const servicio = new ServicioDeVibracion(
  new AdaptadorDeHaptics(),
  AjustesDeAccesibilidad.obtenerInstancia(),
  () => Platform.OS
);

export function vibrarAlMantener() {
  servicio.vibrarAlMantener();
}

export function vibrarAlElegir() {
  servicio.vibrarAlElegir();
}

export function vibrarAlConfirmar() {
  servicio.vibrarAlConfirmar();
}

export function vibrarAlAdvertir() {
  servicio.vibrarAlAdvertir();
}

export function vibrarSuave() {
  servicio.vibrarSuave();
}
