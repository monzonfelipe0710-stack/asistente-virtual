import * as Clipboard from "expo-clipboard";

import { Portapapeles } from "./portapapeles";

export class AdaptadorDePortapapeles implements Portapapeles {
  copiar(texto: string): Promise<boolean> {
    return Clipboard.setStringAsync(texto);
  }
}
