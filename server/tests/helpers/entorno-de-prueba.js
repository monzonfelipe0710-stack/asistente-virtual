// Banderas del chat que un archivo de tests base fija a su valor por defecto, para no depender del
// .env. Una variante (chat-anterior, chat-meta, ...) registra las suyas antes de importar el base.
import { after } from 'node:test';

const POR_DEFECTO = { STREAM_INCREMENTAL: 'true', TIPEO_REESCRITURA: 'true' };
let deLaVariante = {};

export const usarVariante = (valores) => {
  deLaVariante = valores;
};

// Fija los valores por defecto (con los de la variante encima) y los restaura al terminar el archivo.
export const fijarEntornoDePrueba = () => {
  const valores = { ...POR_DEFECTO, ...deLaVariante };
  const originales = Object.fromEntries(Object.keys(valores).map((k) => [k, process.env[k]]));
  Object.assign(process.env, valores);
  after(() => {
    for (const [k, v] of Object.entries(originales)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
};
