import './helpers/base-de-prueba.js';
import { usarVariante } from './helpers/entorno-de-prueba.js';
// Las fallas de OpenAI con STREAM_ESQUEMA=false: el streaming con la línea META, sin el esquema JSON.
usarVariante({ STREAM_ESQUEMA: 'false' });
await import('./fallas-openai.test.js');
