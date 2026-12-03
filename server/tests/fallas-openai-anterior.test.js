import './helpers/base-de-prueba.js';
import { usarVariante } from './helpers/entorno-de-prueba.js';
// Las fallas de OpenAI con STREAM_INCREMENTAL=false: el comportamiento de antes del modo incremental.
usarVariante({ STREAM_INCREMENTAL: 'false' });
await import('./fallas-openai.test.js');
