import * as Haptics from "expo-haptics";

import { Vibrador } from "./vibrador";

export class AdaptadorDeHaptics implements Vibrador {
  impactoMedio(): void {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }

  seleccion(): void {
    Haptics.selectionAsync().catch(() => {});
  }

  exito(): void {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  advertencia(): void {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }

  impactoSuave(): void {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}
