import { AdaptadorDeAsyncStorage } from "./adaptador-de-async-storage";
import type { Almacenamiento } from "./almacenamiento";

export const almacenamiento: Almacenamiento = new AdaptadorDeAsyncStorage();
