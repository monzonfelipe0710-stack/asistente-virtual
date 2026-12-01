import './helpers/base-de-prueba.js';
import 'dotenv/config';
import { describe, it, before, beforeEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

// PATCH /api/mesas/:id para el empleado, por HTTP con los middlewares reales, y que el chat deje de
// dar el horario viejo. Se simulan la búsqueda y el modelo: el modelo responde con el horario que le
// llega en el contexto. La versión del catálogo es la real; con el chequeo cada 10 minutos, lo que
// suben otros archivos en paralelo no vacía la caché de este proceso a mitad de un test.
process.env.CACHE_CHEQUEO_MS = String(10 * 60 * 1000);

const servicio = (ruta) => new URL(`../src/${ruta}`, import.meta.url).href;
let candidatos = [];
let contextos = [];
mock.module(servicio('services/busqueda.service.js'), {
  namedExports: { buscarTramites: async () => candidatos },
});
mock.module(servicio('core/ai/index.js'), {
  namedExports: {
    ia: {
      corregirTexto: async ({ texto }) => texto,
      generarRespuesta: async ({ instruccionSistema }) => {
        const contexto = instruccionSistema.split('Contexto (trámites candidatos):')[1];
        contextos.push(contexto);
        const horario = contexto.match(/horario: ([^,\n]+)/)?.[1] ?? 'sin horario';
        return JSON.stringify({ saludo: '', tipo: 'respuesta', tramiteId: candidatos[0].id, tramitesUsados: [], opciones: [], respuesta: `Atienden de ${horario}.` });
      },
    },
  },
});

const { default: prisma } = await import('../src/config/prisma.js');
const { default: app } = await import('../app.js');
const { responderConsulta } = await import('../src/services/chat.service.js');
const { leerVersion } = await import('../src/services/version-catalogo.service.js');

const DOMINIO = '@mesas-empleado.test.invalid';
const SUFIJO = `mesas-empleado-test-${Date.now()}`;
const INEXISTENTE = 2147483647;

let servidor;
let BASE;
const u = {};
const s = {};
const t = {};
const m = {};

const tokenDe = (usuario) => jwt.sign({ id: usuario.id, rol: usuario.rol, pwd: 0 }, process.env.JWT_SECRET, { expiresIn: '10m' });
const editar = async (mesa, como, cuerpo) => {
  const r = await fetch(`${BASE}/api/mesas/${mesa.id ?? mesa}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenDe(u[como])}` },
    body: JSON.stringify(cuerpo),
  });
  return { status: r.status, json: await r.json() };
};
const leer = (mesa) => prisma.mesaEntrada.findUnique({ where: { id: mesa.id } });

describe('mesas de entrada editables por el empleado de su sector', () => {
  before(async () => {
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    const base = { nombre: 'Prueba Mesas', passwordHash: 'x', estado: 'APROBADO' };
    u.empA = await prisma.usuario.create({ data: { ...base, rol: 'ADMINISTRADOR', email: `a${DOMINIO}` } });
    u.empB = await prisma.usuario.create({ data: { ...base, rol: 'ADMINISTRADOR', email: `b${DOMINIO}` } });
    u.su = await prisma.usuario.create({ data: { ...base, rol: 'SUPERUSUARIO', email: `su${DOMINIO}` } });

    s.A = await prisma.sector.create({ data: { nombre: `A ${SUFIJO}`, tipo: 'ORGANISMO' } });
    s.B = await prisma.sector.create({ data: { nombre: `B ${SUFIJO}`, tipo: 'ORGANISMO' } });
    await prisma.usuarioSector.createMany({ data: [{ usuarioId: u.empA.id, sectorId: s.A.id }, { usuarioId: u.empB.id, sectorId: s.B.id }] });

    t.A = await prisma.tramite.create({ data: { nombre: `Trámite A ${SUFIJO}`, descripcion: 'de prueba', sectorId: s.A.id, encargadoId: u.empA.id } });
    t.B = await prisma.tramite.create({ data: { nombre: `Trámite B ${SUFIJO}`, descripcion: 'de prueba', sectorId: s.B.id, encargadoId: u.empB.id } });

    const mesa = async (clave, datos, tramites) => {
      m[clave] = await prisma.mesaEntrada.create({
        data: { nombre: `Mesa ${clave} ${SUFIJO}`, direccion: 'San Martín 123', horario: '7 a 13', telefono: '0370 4426000', email: 'mesa@example.invalid', ...datos },
      });
      if (tramites.length > 0) await prisma.tramiteMesa.createMany({ data: tramites.map((tr) => ({ tramiteId: tr.id, mesaId: m[clave].id })) });
    };
    await mesa('propia', { sectorId: s.A.id }, [t.A]);
    await mesa('propiaSinTramites', { sectorId: s.A.id }, []);
    await mesa('compartida', { sectorId: s.A.id }, [t.A, t.B]);
    await mesa('deTramitesAjenos', { sectorId: s.A.id }, [t.B]);
    await mesa('general', { sectorId: s.A.id, esGeneral: true }, [t.A]);
    await mesa('sinSector', { sectorId: null }, [t.A]);
    await mesa('deB', { sectorId: s.B.id }, [t.B]);

    servidor = await new Promise((r) => { const srv = app.listen(0, '127.0.0.1', () => r(srv)); });
    BASE = `http://127.0.0.1:${servidor.address().port}`;
  });

  beforeEach(() => {
    candidatos = [{ id: t.A.id }];
    contextos = [];
  });

  after(async () => {
    servidor?.close();
    const tramites = [t.A?.id, t.B?.id].filter(Boolean);
    await prisma.consulta.deleteMany({ where: { tramiteId: { in: tramites } } });
    await prisma.mesaEntrada.deleteMany({ where: { nombre: { endsWith: SUFIJO } } });
    await prisma.tramite.deleteMany({ where: { id: { in: tramites } } });
    await prisma.sector.deleteMany({ where: { id: { in: [s.A?.id, s.B?.id].filter(Boolean) } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    await prisma.$disconnect();
  });

  it('el empleado edita horario, teléfono y email de una mesa de su sector; el resto se descarta', async () => {
    const r = await editar(m.propiaSinTramites, 'empA', {
      horario: 'Lunes a viernes de 8 a 14', telefono: '(54) 0370 - 4426000 / Int. 268', email: 'nueva@example.invalid',
      nombre: 'Otro nombre', direccion: 'Otra 1', localidad: 'Clorinda', sectorId: s.B.id, esGeneral: true,
    });
    assert.equal(r.status, 200);
    const fila = await leer(m.propiaSinTramites);
    assert.deepEqual(
      [fila.horario, fila.telefono, fila.email],
      ['Lunes a viernes de 8 a 14', '(54) 0370 - 4426000 / Int. 268', 'nueva@example.invalid'],
    );
    assert.deepEqual(
      [fila.nombre, fila.direccion, fila.localidad, fila.sectorId, fila.esGeneral],
      [m.propiaSinTramites.nombre, 'San Martín 123', null, s.A.id, false],
    );
  });

  it('una mesa de otro sector, o inexistente, responde 404 y no cambia', async () => {
    for (const [mesa, como] of [[m.propia, 'empB'], [m.deB, 'empA']]) {
      const r = await editar(mesa, como, { horario: '9 a 10' });
      assert.equal(r.status, 404);
      assert.deepEqual(r.json, { error: 'Mesa de entrada no encontrada.' });
      assert.equal((await leer(mesa)).horario, '7 a 13');
    }
    assert.equal((await editar(INEXISTENTE, 'empA', { horario: '9 a 10' })).status, 404);
    // El 404 va antes que la validación: un cuerpo inválido no revela que la mesa existe.
    assert.equal((await editar(m.deB, 'empA', { horario: 'sin hora' })).status, 404);
  });

  it('compartida entre sectores, de trámites de otro sector, general o sin sector: 404 para el empleado; el superusuario sí la edita', async () => {
    for (const clave of ['compartida', 'deTramitesAjenos', 'general', 'sinSector']) {
      assert.equal((await editar(m[clave], 'empA', { horario: '9 a 10' })).status, 404, clave);
      assert.equal((await leer(m[clave])).horario, '7 a 13', clave);
      assert.equal((await editar(m[clave], 'su', { horario: '9 a 10' })).status, 200, clave);
      assert.equal((await leer(m[clave])).horario, '9 a 10', clave);
    }
  });

  it('el superusuario sigue pudiendo cambiar nombre, dirección, sector y si es general', async () => {
    const r = await editar(m.deB, 'su', { nombre: `Mesa deB ${SUFIJO}`, direccion: 'Belgrano 50', sectorId: s.A.id, esGeneral: true });
    assert.equal(r.status, 200);
    const fila = await leer(m.deB);
    assert.deepEqual([fila.direccion, fila.sectorId, fila.esGeneral], ['Belgrano 50', s.A.id, true]);
  });

  it('valida formato y largo de horario, teléfono y email', async () => {
    const casos = [
      [{ horario: 'por la mañana' }, 'El horario tiene que incluir al menos una hora (por ejemplo, "Lunes a viernes de 7 a 13").'],
      [{ horario: '   ' }, 'El horario no puede quedar vacío.'],
      [{ horario: `de 7 a 13 ${'x'.repeat(150)}` }, 'El horario no puede superar los 150 caracteres.'],
      [{ telefono: '4426' }, 'El teléfono tiene que tener al menos 6 dígitos.'],
      [{ telefono: '0370 4426000 #12' }, 'El teléfono solo puede tener números, letras, espacios y los signos + ( ) - / . : ,'],
      [{ telefono: `0370 4426000 ${'1'.repeat(80)}` }, 'El teléfono no puede superar los 80 caracteres.'],
      [{ email: 'no-es-un-email' }, 'El email no es válido.'],
      [{ email: `${'a'.repeat(120)}@example.invalid` }, 'El email no puede superar los 120 caracteres.'],
    ];
    for (const [cuerpo, mensaje] of casos) {
      for (const como of ['empA', 'su']) {
        const r = await editar(m.propia, como, cuerpo);
        assert.equal(r.status, 400, `${como} ${JSON.stringify(cuerpo)}`);
        assert.deepEqual(r.json, { error: mensaje });
      }
    }
    assert.equal((await leer(m.propia)).horario, '7 a 13');
  });

  it('editar la mesa vacía la caché del chat, sube la versión del catálogo y el chat da el horario nuevo', async () => {
    const pregunta = [{ rol: 'usuario', texto: `horario de la mesa ${SUFIJO}` }];
    const primera = await responderConsulta(pregunta);
    assert.equal(primera.respuesta, 'Atienden de 7 a 13.');
    assert.equal((await responderConsulta(pregunta)).respuesta, 'Atienden de 7 a 13.');
    assert.equal(contextos.length, 1, 'la segunda vez sale de la caché, sin llamar al modelo');

    const versionAntes = BigInt(await leerVersion());
    assert.equal((await editar(m.propia, 'empA', { horario: '8 a 14' })).status, 200);

    const nueva = await responderConsulta(pregunta);
    assert.equal(contextos.length, 2, 'después de editar, la caché ya no la tiene');
    assert.match(contextos[1], /horario: 8 a 14/);
    assert.equal(nueva.respuesta, 'Atienden de 8 a 14.');

    // El aviso a los otros procesos va en segundo plano después de responder.
    let versionDespues = BigInt(await leerVersion());
    for (let i = 0; i < 50 && versionDespues <= versionAntes; i += 1) {
      await new Promise((r) => setTimeout(r, 20));
      versionDespues = BigInt(await leerVersion());
    }
    assert.ok(versionDespues > versionAntes, 'la versión del catálogo subió');
  });
});
