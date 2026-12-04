import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Almacenamiento } from "./almacenamiento";

export class AdaptadorDeAsyncStorage implements Almacenamiento {
  async leer<T>(clave: string, porDefecto: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(clave);
      return raw ? (JSON.parse(raw) as T) : porDefecto;
    } catch {
      return porDefecto;
    }
  }

  async escribir(clave: string, valor: unknown): Promise<boolean> {
    try {
      await AsyncStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      return false;
    }
  }
}
