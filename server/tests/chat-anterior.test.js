import './helpers/base-de-prueba.js';
import { usarVariante } from './helpers/entorno-de-prueba.js';
// Los tests del chat con STREAM_INCREMENTAL=false: el comportamiento de antes del modo incremental.
usarVariante({ STREAM_INCREMENTAL: 'false' });
await import('./chat.test.js');
