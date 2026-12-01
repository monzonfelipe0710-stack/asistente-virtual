import './helpers/base-de-prueba.js';
import 'dotenv/config';
import { describe, it, before, beforeEach, afterEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import https from 'node:https';

// PADRON_MODO y las fallas del padrón. Se simula https.request: nunca se llama al padrón real.
// turnos.service es el real, así que se prueba también cómo interpreta cada respuesta. El resto
// de node:https queda real (app.js carga módulos que usan https.Agent).
let escenario;
let pedidos;
mock.module('node:https', {
  defaultExport: {
    ...https,
    request: (url, opciones, alResponder) => {
      pedidos.push(url);
      const req = new EventEmitter();
      req.end = () => setImmediate(() => escenario(req, alResponder));
      return req;
    },
  },
});

const responder = (status, texto) => (req, alResponder) => {
  const res = new EventEmitter();
  res.statusCode = status;
  res.setEncoding = () => {};
  alResponder(res);
  res.emit('data', texto);
  res.emit('end');
};
const fallar = (err) => (req) => req.emit('error', err);
const tiempoAgotado = () => Object.assign(new Error('The operation was aborted'), {
  name: 'AbortError', cause: new DOMException('timeout', 'TimeoutError'),
});

const XML_ANA = '<result><resultid>done</resultid><nombre>ANA</nombre><apellido>GÓMEZ</apellido><cuil>27123456784</cuil></result>';
const XML_SIN_DATOS = '<result><resultid>done</resultid><nombre>SIN DATOS</nombre><apellido>SIN DATOS</apellido><cuil>.</cuil></result>';

const { default: prisma } = await import('../src/config/prisma.js');
const { registrarCiudadano } = await import('../src/controllers/usuario.controller.js');
const { modoPadron } = await import('../src/config/padron.js');
const { default: app } = await import('../app.js');

const DOMINIO = '@padron-modos.test.invalid';
const PASSWORD = 'clave-de-prueba';
const noDisponible = { statusCode: 503, message: 'No pudimos verificar tu identidad ahora mismo porque el servicio de padrón no está disponible. Probá de nuevo en unos minutos.' };
const noEncontrada = { statusCode: 422, message: 'No pudimos verificar tus datos en el padrón. Revisá el DNI y el sexo.' };
const zod = (mensaje) => (err) => err.name === 'ZodError' && err.issues[0].message === mensaje;

const dniLibre = async () => {
  for (;;) {
    const dni = String(60000000 + Math.floor(Math.random() * 9999999));
    if ((await prisma.usuario.count({ where: { dni } })) === 0) return dni;
  }
};

let numero = 0;
const registrar = async (datos) => {
  const body = { email: `persona${++numero}${DOMINIO}`, password: PASSWORD, ...datos };
  const res = { status(c) { res.codigo = c; return res; }, json(b) { res.cuerpo = b; return res; } };
  await registrarCiudadano({ body }, res);
  return res;
};
const guardado = (dni) => prisma.usuario.findUnique({ where: { dni }, select: { nombre: true, genero: true, cuil: true, estado: true } });

const ENTORNO = { PADRON_MODO: process.env.PADRON_MODO, TURNOS_URL: process.env.TURNOS_URL };
let logs;

describe('modos del padrón en el registro', () => {
  before(() => prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } }));
  beforeEach(() => {
    pedidos = [];
    escenario = responder(200, XML_ANA);
    process.env.TURNOS_URL = 'https://padron.example.invalid/getDataSIP.php';
    delete process.env.PADRON_MODO;
    logs = mock.method(console, 'error', () => {});
  });
  afterEach(() => {
    logs.mock.restore();
    for (const [clave, valor] of Object.entries(ENTORNO)) {
      if (valor === undefined) delete process.env[clave];
      else process.env[clave] = valor;
    }
  });
  after(async () => {
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    await prisma.$disconnect();
  });

  const logDeFalla = (dni) => {
    assert.equal(logs.mock.callCount(), 1);
    const linea = logs.mock.calls[0].arguments.join(' ');
    assert.ok(!linea.includes(dni), 'el log no lleva el DNI');
    return linea;
  };

  describe('PADRON_MODO', () => {
    it('por defecto es obligatorio; acepta los dos valores y rechaza cualquier otro', () => {
      assert.equal(modoPadron(), 'obligatorio');
      process.env.PADRON_MODO = 'desactivado';
      assert.equal(modoPadron(), 'desactivado');
      process.env.PADRON_MODO = 'degradado';
      assert.throws(() => modoPadron(), /PADRON_MODO debe ser uno de: obligatorio, desactivado/);
    });
  });

  describe('obligatorio', () => {
    it('con éxito, igual que antes: nombre y CUIL del padrón, ignorando lo tipeado', async () => {
      const dni = await dniLibre();
      assert.equal((await registrar({ dni, genero: 'F', nombre: 'Otra', apellido: 'Persona' })).codigo, 201);
      assert.equal(pedidos.length, 1);
      assert.deepEqual(await guardado(dni), { nombre: 'ANA GÓMEZ', genero: 'F', cuil: '27123456784', estado: 'APROBADO' });
      assert.equal(logs.mock.callCount(), 0);
    });

    it('persona no encontrada: 422, sin log de falla', async () => {
      for (const xml of [XML_SIN_DATOS, '<result><resultid>error</resultid></result>']) {
        escenario = responder(200, xml);
        const dni = await dniLibre();
        await assert.rejects(registrar({ dni, genero: 'M' }), noEncontrada);
        assert.equal(await guardado(dni), null);
      }
      assert.equal(logs.mock.callCount(), 0);
    });

    const fallas = [
      ['caída de la red', () => fallar(Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' })), 'red'],
      ['tiempo agotado', () => fallar(tiempoAgotado()), 'tiempo_agotado'],
      ['403', () => responder(403, '<html>Forbidden</html>'), 'http_403'],
      ['500', () => responder(500, ''), 'no_2xx'],
      ['HTML con 200', () => responder(200, '<html><body>Mantenimiento</body></html>'), 'malformada'],
      ['respuesta vacía', () => responder(200, ''), 'malformada'],
      ['sin los campos esperados', () => responder(200, '<result><resultid>done</resultid></result>'), 'malformada'],
    ];
    for (const [caso, armar, tipo] of fallas) {
      it(`${caso}: 503 y el log dice "${tipo}" sin datos personales`, async () => {
        escenario = armar();
        const dni = await dniLibre();
        await assert.rejects(registrar({ dni, genero: 'M' }), noDisponible);
        assert.equal(await guardado(dni), null);
        assert.match(logDeFalla(dni), new RegExp(`\\(${tipo}\\)`));
      });
    }

    it('sin TURNOS_URL: 503 sin intentar la consulta', async () => {
      delete process.env.TURNOS_URL;
      const dni = await dniLibre();
      await assert.rejects(registrar({ dni, genero: 'M' }), noDisponible);
      assert.equal(pedidos.length, 0);
      assert.match(logDeFalla(dni), /\(sin_configurar\)/);
    });
  });

  describe('desactivado', () => {
    beforeEach(() => { process.env.PADRON_MODO = 'desactivado'; });

    it('no consulta el padrón (ni sin TURNOS_URL) y guarda el nombre y apellido tal como vienen, sin CUIL', async () => {
      delete process.env.TURNOS_URL;
      const dni = await dniLibre();
      const res = await registrar({ dni, genero: 'M', nombre: '  Juan Pablo ', apellido: "D'Angelo-Pérez" });
      assert.equal(res.codigo, 201);
      assert.equal(pedidos.length, 0);
      assert.deepEqual(await guardado(dni), { nombre: "Juan Pablo D'Angelo-Pérez", genero: 'M', cuil: null, estado: 'APROBADO' });
    });

    it('con X también usa lo tipeado', async () => {
      const dni = await dniLibre();
      assert.equal((await registrar({ dni, genero: 'X', nombre: 'Alex', apellido: 'Ruiz' })).codigo, 201);
      assert.equal((await guardado(dni)).nombre, 'Alex Ruiz');
      assert.equal(pedidos.length, 0);
    });

    it('sin nombre o sin apellido responde 400 y no crea nada', async () => {
      const dni = await dniLibre();
      await assert.rejects(registrar({ dni, genero: 'F' }), zod('El nombre es obligatorio.'));
      await assert.rejects(registrar({ dni, genero: 'F', nombre: 'Ana', apellido: '   ' }), zod('El apellido es obligatorio.'));
      assert.equal(await guardado(dni), null);
    });

    it('valida largo y caracteres del nombre y apellido', async () => {
      const dni = await dniLibre();
      await assert.rejects(
        registrar({ dni, genero: 'F', nombre: '<script>', apellido: 'Gómez' }),
        zod('El nombre solo puede tener letras, espacios, apóstrofos, puntos y guiones.'),
      );
      await assert.rejects(
        registrar({ dni, genero: 'F', nombre: 'Ana', apellido: 'Gómez1' }),
        zod('El apellido solo puede tener letras, espacios, apóstrofos, puntos y guiones.'),
      );
      await assert.rejects(
        registrar({ dni, genero: 'F', nombre: 'A'.repeat(61), apellido: 'Gómez' }),
        zod('El nombre no puede superar los 60 caracteres.'),
      );
      assert.equal(await guardado(dni), null);
    });

    it('mantiene las demás validaciones: DNI, contraseña, email y DNI repetidos', async () => {
      const persona = { genero: 'F', nombre: 'Ana', apellido: 'Gómez' };
      await assert.rejects(registrar({ ...persona, dni: '123' }), zod('El DNI debe tener 7 u 8 dígitos.'));
      await assert.rejects(registrar({ ...persona, dni: await dniLibre(), password: 'corta' }), zod('La contraseña debe tener al menos 8 caracteres.'));

      const dni = await dniLibre();
      assert.equal((await registrar({ ...persona, dni })).codigo, 201);
      await assert.rejects(registrar({ ...persona, dni }), { statusCode: 409, message: 'Ya existe una cuenta registrada con ese DNI.' });
      const email = `repetido${DOMINIO}`;
      assert.equal((await registrar({ ...persona, dni: await dniLibre(), email })).codigo, 201);
      await assert.rejects(registrar({ ...persona, dni: await dniLibre(), email }), { statusCode: 409, message: 'Ya existe una cuenta registrada con ese correo.' });
    });

    it('el limitador de registro sigue activo: el sexto pedido de la hora responde 429', async () => {
      const servidor = await new Promise((r) => { const srv = app.listen(0, '127.0.0.1', () => r(srv)); });
      try {
        const url = `http://127.0.0.1:${servidor.address().port}/api/usuarios/registro-ciudadano`;
        const estados = [];
        for (let i = 0; i < 6; i += 1) {
          const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
          estados.push(r.status);
        }
        assert.deepEqual(estados, [400, 400, 400, 400, 400, 429]);
      } finally {
        servidor.close();
      }
    });
  });
});
