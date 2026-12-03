export interface Almacenamiento {
  leer<T>(clave: string, porDefecto: T): Promise<T>;
  escribir(clave: string, valor: unknown): Promise<boolean>;
}
