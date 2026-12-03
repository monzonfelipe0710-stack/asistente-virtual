import './helpers/base-de-prueba.js';
import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

import prisma from '../src/config/prisma.js';
import { calificaciones } from '../src/controllers/metrica.controller.js';
import { alcanceSectores } from '../src/middlewares/propiedad.middleware.js';

// GET /api/metricas/calificaciones según el rol. Consultas de 2019 para no mezclar datos de otros archivos.
const DOMINIO = '@quejas-empleado.test.invalid';
const SUFIJO = `quejas-empleado-test-${Date.now()}`;
const RANGO = { desde: '2019-01-01', hasta: '2019-12-31' };

const u = {};
const t = {};
const sectores = [];
const consultas = [];

const llamar = async (usuario, query = RANGO) => {
  const res = { json(cuerpo) { res.cuerpo = cuerpo; return res; } };
  const req = { usuario, query };
  await alcanceSectores(req, res, () => {});
  await calificaciones(req, res);
  return res.cuerpo;
};

const motivos = (pares) => {
  const base = { 'No respondió mi pregunta': 0, 'La información no es correcta': 0, 'La respuesta fue confusa': 0, 'No era lo que buscaba': 0, 'Otro motivo': 0, ...pares };
  return Object.entries(base).map(([motivo, cantidad]) => ({ motivo, cantidad }));
};

describe('quejas ("no me sirvió") por trámite para el empleado', () => {
  before(async () => {
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    const base = { nombre: 'Prueba Quejas', passwordHash: 'x', estado: 'APROBADO' };
    u.empA = await prisma.usuario.create({ data: { ...base, rol: 'ADMINISTRADOR', email: `a${DOMINIO}` } });
    u.empSinQuejas = await prisma.usuario.create({ data: { ...base, rol: 'ADMINISTRADOR', email: `c${DOMINIO}` } });
    u.su = await prisma.usuario.create({ data: { ...base, rol: 'SUPERUSUARIO', email: `su${DOMINIO}` } });
    u.ciudadano = await prisma.usuario.create({
      data: { ...base, nombre: 'Ciudadana Secreta', rol: 'CIUDADANO', email: `ciud${DOMINIO}`, dni: `8${Date.now()}`.slice(0, 8) },
    });

    const sector = async (clave) => {
      const s = await prisma.sector.create({ data: { nombre: `${clave} ${SUFIJO}`, tipo: 'DEPARTAMENTO' } });
      sectores.push(s.id);
      return s;
    };
    const sA = await sector('A');
    const sB = await sector('B');
    const sC = await sector('C');
    await prisma.usuarioSector.createMany({ data: [{ usuarioId: u.empA.id, sectorId: sA.id }, { usuarioId: u.empSinQuejas.id, sectorId: sC.id }] });

    const tramite = (clave, s) => prisma.tramite.create({ data: { nombre: `${clave} ${SUFIJO}`, descripcion: 'x', sectorId: s.id, encargadoId: u.su.id } });
    t.a1 = await tramite('A1', sA);
    t.a2 = await tramite('A2', sA);
    t.aSinQuejas = await tramite('A3', sA);
    t.b = await tramite('B1', sB);
    t.c = await tramite('C1', sC);

    let n = 0;
    const consulta = async (tramiteId, calificacion, motivoCalificacion = null) => {
      n += 1;
      consultas.push(await prisma.consulta.create({
        data: {
          textoConsulta: `texto secreto ${n} ${SUFIJO}`, respuesta: 'r', tramiteId, calificacion, motivoCalificacion,
          fecha: new Date('2019-05-10T12:00:00Z'), usuarioId: u.ciudadano.id, calificarToken: `${SUFIJO}-${n}`,
        },
      }));
    };
    await consulta(t.a1.id, 0, 'La información no es correcta');
    await consulta(t.a1.id, 1);
    await consulta(t.a2.id, 0, 'La información no es correcta');
    await consulta(t.a2.id, 0, 'no respondió mi pregunta');
    await consulta(t.a2.id, 0, 'algo inventado');
    await consulta(t.a2.id, 0);
    await consulta(t.aSinQuejas.id, 1);
    await consulta(t.b.id, 0, 'La respuesta fue confusa');
    await consulta(t.c.id, 1);
  });

  after(async () => {
    await prisma.consulta.deleteMany({ where: { id: { in: consultas.map((c) => c.id) } } });
    await prisma.tramite.deleteMany({ where: { sectorId: { in: sectores } } });
    await prisma.sector.deleteMany({ where: { id: { in: sectores } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    await prisma.$disconnect();
  });

  it('el empleado de A ve solo trámites de A con quejas, de más a menos, con el desglose por motivo', async () => {
    assert.deepEqual(await llamar(u.empA), {
      porTramite: [
        {
          tramiteId: t.a2.id, nombre: t.a2.nombre, noUtiles: 4, sinMotivo: 1,
          porMotivo: motivos({ 'La información no es correcta': 1, 'No respondió mi pregunta': 1, 'Otro motivo': 1 }),
        },
        { tramiteId: t.a1.id, nombre: t.a1.nombre, noUtiles: 1, sinMotivo: 0, porMotivo: motivos({ 'La información no es correcta': 1 }) },
      ],
    });
  });

  it('el empleado no recibe porcentajes, promedio, satisfacción, útiles ni tópicos', async () => {
    const texto = JSON.stringify(await llamar(u.empA));
    for (const campo of ['satisfaccion', 'promedio', 'utiles"', 'porTopico', '"total"']) assert.ok(!texto.includes(campo), campo);
  });

  it('el empleado no ve otros sectores, ni filtrando por un trámite ajeno', async () => {
    assert.deepEqual(await llamar(u.empA, { ...RANGO, tramiteId: String(t.b.id) }), { porTramite: [] });
    assert.deepEqual(await llamar(u.empA, { ...RANGO, tramiteId: String(t.a1.id) }), {
      porTramite: [{ tramiteId: t.a1.id, nombre: t.a1.nombre, noUtiles: 1, sinMotivo: 0, porMotivo: motivos({ 'La información no es correcta': 1 }) }],
    });
  });

  it('un empleado sin quejas en su sector recibe la lista vacía', async () => {
    assert.deepEqual(await llamar(u.empSinQuejas), { porTramite: [] });
  });

  it('el superusuario mantiene el formato completo y ve todos los sectores', async () => {
    const r = await llamar(u.su);
    for (const campo of ['total', 'utiles', 'noUtiles', 'satisfaccion', 'porMotivo', 'sinMotivo', 'porTopico', 'promedio', 'porTramite']) {
      assert.ok(campo in r, campo);
    }
    const nuestros = r.porTramite.filter((x) => Object.values(t).some((tr) => tr.id === x.tramiteId));
    assert.deepEqual(nuestros.map((x) => x.tramiteId).sort(), [t.a1.id, t.a2.id, t.aSinQuejas.id, t.b.id, t.c.id].sort());
    assert.deepEqual(Object.keys(nuestros[0]).sort(), ['noUtiles', 'nombre', 'satisfaccion', 'total', 'tramiteId', 'utiles']);
  });

  it('ninguna respuesta trae datos de personas ni textos de consultas', async () => {
    for (const usuario of [u.empA, u.su]) {
      const texto = JSON.stringify(await llamar(usuario));
      for (const dato of [u.ciudadano.email, u.ciudadano.dni, u.ciudadano.nombre, 'texto secreto', 'usuarioId', 'calificarToken']) {
        assert.ok(!texto.includes(dato), `${usuario.rol} trae ${dato}`);
      }
    }
  });
});
