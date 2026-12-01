import './helpers/base-de-prueba.js';
import 'dotenv/config';
import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';

import prisma from '../src/config/prisma.js';
import * as cache from '../src/services/cache.service.js';
import { normalizarNombre as normalizar } from '../src/utils/texto.js';
import { TOPES_RESUMEN, TRAMITES_DESTACADOS, armarResumen, armarTexto, leerPublicados, mezclaEstable, obtenerResumenCatalogo } from '../src/services/catalogo.service.js';
import { obtenerJurisdicciones } from '../src/services/jurisdiccion.service.js';

// Un catálogo en memoria: no toca la base.
const SECTORES = new Map([
  [1, { nombre: 'Registro Civil', jurisdiccion: 'PROVINCIAL', localidad: null }],
  [2, { nombre: 'Rentas', jurisdiccion: 'PROVINCIAL', localidad: null }],
  [3, { nombre: 'Delegación Clorinda', jurisdiccion: 'PROVINCIAL', localidad: 'Clorinda' }],
  [4, { nombre: 'Migraciones', jurisdiccion: 'NACIONAL', localidad: null }],
  ...['Formosa', 'Clorinda', 'Pirané', 'El Colorado', 'Ibarreta', 'Laguna Blanca'].map((l, i) => [10 + i, { nombre: `Municipalidad de ${l}`, jurisdiccion: 'MUNICIPAL', localidad: l }]),
]);
let siguiente = 0;
const tramite = (nombre, sectorId, consultas = 0) => ({ id: ++siguiente, nombre, sectorId, sector: SECTORES.get(sectorId).nombre, consultas });
const sintetico = () => {
  siguiente = 0;
  return [
    tramite('Pasaporte', 1, 3),
    tramite('Acta de nacimiento', 1, 9),
    tramite('Acta de matrimonio', 1),
    tramite('Ingresos brutos', 2, 5),
    tramite('Ingresos brutos', 3),
    tramite('Visa de residencia', 4),
    ...[10, 11, 12, 13, 14, 15].flatMap((s, i) => Array.from({ length: 6 - i }, (_, j) => tramite(j === 0 ? 'Habilitación comercial' : `Trámite ${j} ${s}`, s, j === 1 ? 2 : 0))),
  ];
};

describe('resumen del catálogo (en memoria)', () => {
  const r = armarResumen(sintetico(), SECTORES);
  const texto = armarTexto(r);

  it('cuenta por jurisdicción y agrupa los municipales por localidad', () => {
    assert.deepEqual(r.porJurisdiccion, { PROVINCIAL: 5, MUNICIPAL: 21, NACIONAL: 1 });
    assert.equal(r.localidadesMunicipales, 6);
    assert.match(texto, /^- Trámites publicados: 27 \(5 provinciales, 21 municipales de 6 localidades, 1 nacional\)\.$/m);
    const titulos = r.grupos.map((g) => (g.jurisdiccion === 'MUNICIPAL' ? g.localidad : g.jurisdiccion));
    assert.deepEqual(titulos, ['PROVINCIAL', 'Formosa', 'Clorinda', 'Pirané', 'El Colorado', 'NACIONAL']);
  });

  it('una delegación provincial con localidad cuenta como provincial', () => {
    assert.equal(r.grupos[0].cantidad, 5);
    assert.ok(r.grupos[0].sectores.some((s) => s.nombre === 'Delegación Clorinda'));
  });

  it('acota las localidades con detalle y nombra las otras con su cantidad', () => {
    assert.equal(r.grupos.filter((g) => g.jurisdiccion === 'MUNICIPAL').length, TOPES_RESUMEN.localidadesConDetalle);
    assert.match(texto, /^- Otras localidades con trámites municipales: Ibarreta \(2\); Laguna Blanca \(1\)\.$/m);
  });

  it('los ejemplos van por consultas y después en un orden estable que no es el alfabético', () => {
    assert.deepEqual(r.destacados.slice(0, 3), ['Pasaporte', 'Acta de nacimiento', 'Ingresos brutos']);
    const sinConsultas = sintetico().filter((t) => t.consultas === 0);
    const esperado = [...sinConsultas].sort((a, b) => mezclaEstable(a.id) - mezclaEstable(b.id)).map((t) => t.nombre);
    const alfabetico = [...sinConsultas].map((t) => t.nombre).sort((a, b) => a.localeCompare(b, 'es'));
    assert.notDeepEqual(esperado, alfabetico);
    assert.deepEqual(armarResumen(sintetico(), SECTORES), r, 'el mismo catálogo da el mismo resumen');
  });

  it('no repite un nombre en todo el resumen', () => {
    assert.equal(new Set(r.ejemplos.map(normalizar)).size, r.ejemplos.length);
    assert.equal(r.ejemplos.filter((e) => e === 'Habilitación comercial').length, 1);
    for (const g of r.grupos) assert.ok(g.ejemplos.length <= TOPES_RESUMEN.ejemplosPorGrupo);
  });

  it('cada grupo muestra sus sectores con la cantidad, de más a menos', () => {
    for (const g of r.grupos) {
      for (let i = 1; i < g.sectores.length; i++) assert.ok(g.sectores[i - 1].cantidad >= g.sectores[i].cantidad);
      for (const s of g.sectores) assert.ok(texto.includes(`${s.nombre} (${s.cantidad})`));
    }
    assert.match(texto, /^- Trámites municipales de Formosa \(6\)\. Sectores con más trámites: Municipalidad de Formosa \(6\)\. Ejemplos: /m);
  });
});

// Un sector propio con sus trámites y consultas: las cuentas y el orden se comprueban solo sobre eso,
// así que lo que otros archivos crean o borran en paralelo no cambia el resultado.
describe('resumen del catálogo (datos propios)', () => {
  const SUFIJO = `catalogo-test-${Date.now()}`;
  const DOMINIO = '@catalogo.test.invalid';
  let sector;
  const t = {};

  before(async () => {
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
    const encargado = await prisma.usuario.create({
      data: { nombre: 'Prueba', email: `encargado${DOMINIO}`, passwordHash: 'x', rol: 'ADMINISTRADOR', estado: 'APROBADO' },
    });
    sector = await prisma.sector.create({ data: { nombre: `Sector ${SUFIJO}`, tipo: 'ORGANISMO' } });
    const tramite = (clave, nombre, publicado = true) =>
      prisma.tramite.create({ data: { nombre: `${nombre} ${SUFIJO}`, descripcion: 'x', sectorId: sector.id, encargadoId: encargado.id, publicado } })
        .then((creado) => { t[clave] = creado; });
    await tramite('masConsultado', 'Más consultado');
    await tramite('segundo', 'Segundo');
    await tramite('trampa', 'Solo consultas que no cuentan');
    for (let i = 1; i <= 7; i += 1) await tramite(`otro${i}`, `Otro ${i}`);
    await tramite('repetido', 'Segundo');
    await tramite('borrador', 'Borrador muy consultado', false);

    const consultas = (tramiteId, cantidad, datos = {}) => prisma.consulta.createMany({
      data: Array.from({ length: cantidad }, (_, i) => ({ textoConsulta: `c${i} ${SUFIJO}`, tramiteId, encontrado: true, ...datos })),
    });
    await consultas(t.masConsultado.id, 4);
    await consultas(t.masConsultado.id, 3, { encontrado: false });
    await consultas(t.segundo.id, 3);
    // No cuentan: no encontradas, aclaraciones, o de un trámite sin publicar.
    await consultas(t.trampa.id, 6, { encontrado: false });
    await consultas(t.trampa.id, 6, { tipo: 'aclaracion' });
    await consultas(t.borrador.id, 9);
    cache.limpiar();
  });

  after(async () => {
    const ids = Object.values(t).map((x) => x.id);
    await prisma.consulta.deleteMany({ where: { tramiteId: { in: ids } } });
    await prisma.tramite.deleteMany({ where: { id: { in: ids } } });
    if (sector) await prisma.sector.delete({ where: { id: sector.id } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });
  });

  it('cuenta solo las consultas encontradas de tipo respuesta, y solo de trámites publicados', async () => {
    const publicados = await leerPublicados({ sectorIds: [sector.id] });
    const consultasDe = new Map(publicados.map((x) => [x.id, x.consultas]));
    assert.equal(consultasDe.size, 11, 'los 11 publicados del sector, sin el borrador');
    assert.equal(consultasDe.get(t.masConsultado.id), 4);
    assert.equal(consultasDe.get(t.segundo.id), 3);
    assert.equal(consultasDe.get(t.trampa.id), 0);
    assert.ok(!consultasDe.has(t.borrador.id));
  });

  it(`los ${TOPES_RESUMEN.ejemplos} ejemplos van del más consultado al menos, después en el orden estable, sin nombres repetidos`, async () => {
    const publicados = await leerPublicados({ sectorIds: [sector.id] });
    const { destacados: ejemplos } = armarResumen(publicados, await obtenerJurisdicciones());

    const sinConsultas = [t.trampa, t.repetido, ...Array.from({ length: 7 }, (_, i) => t[`otro${i + 1}`])]
      .sort((a, b) => mezclaEstable(a.id) - mezclaEstable(b.id))
      .map((x) => x.nombre)
      .filter((nombre) => nombre !== t.segundo.nombre);
    assert.deepEqual(ejemplos, [t.masConsultado.nombre, t.segundo.nombre, ...sinConsultas].slice(0, TOPES_RESUMEN.ejemplos));
    assert.equal(new Set(ejemplos.map(normalizar)).size, ejemplos.length);

    const nombresPublicados = new Set(publicados.map((x) => x.nombre));
    assert.ok(ejemplos.every((nombre) => nombresPublicados.has(nombre)), 'todos los ejemplos son trámites publicados');
  });

  it('una consulta nueva cambia el orden en la próxima lectura', async () => {
    await prisma.consulta.createMany({
      data: Array.from({ length: 2 }, (_, i) => ({ textoConsulta: `extra${i} ${SUFIJO}`, tramiteId: t.segundo.id, encontrado: true })),
    });
    const publicados = await leerPublicados({ sectorIds: [sector.id] });
    const { destacados: ejemplos } = armarResumen(publicados, await obtenerJurisdicciones());
    assert.deepEqual(ejemplos.slice(0, 2), [t.segundo.nombre, t.masConsultado.nombre]);
  });
});

// Lee el catálogo de la base de los tests: no crea ni modifica nada.
describe('resumen del catálogo (base)', () => {
  beforeEach(() => cache.limpiar());
  after(() => prisma.$disconnect());

  it('cuenta los trámites publicados y los reparte por jurisdicción', async () => {
    // Otros archivos de test crean y borran trámites publicados en paralelo: solo se compara si
    // la cuenta no cambió mientras se armaba el resumen.
    const contar = () => prisma.tramite.count({ where: { publicado: true } });
    let r, antes, despues;
    for (let intento = 0; intento < 10; intento++) {
      cache.limpiar();
      antes = await contar();
      r = await obtenerResumenCatalogo();
      despues = await contar();
      if (antes === despues) break;
      await new Promise((resolver) => setTimeout(resolver, 300));
    }
    assert.equal(antes, despues, 'el catálogo cambió en cada intento');
    assert.equal(r.totalPublicados, antes);
    assert.equal(Object.values(r.porJurisdiccion).reduce((a, b) => a + b, 0), r.totalPublicados);
    assert.match(r.texto, new RegExp(`Trámites publicados: ${r.totalPublicados}[ .]`));
  });

  // Lo que depende de qué trámites hay o cuántas consultas tienen se prueba con datos propios (ver
  // "datos propios"): otros archivos crean trámites publicados y consultas en paralelo. Los
  // destacados son del catálogo real y ningún test los cambia.
  it(`trae ${TOPES_RESUMEN.ejemplos} ejemplos, sin nombres repetidos, empezando por los destacados`, async () => {
    const { destacados: ejemplos, texto } = await obtenerResumenCatalogo();
    assert.equal(ejemplos.length, TOPES_RESUMEN.ejemplos);
    assert.equal(new Set(ejemplos.map(normalizar)).size, ejemplos.length);
    assert.ok(texto.includes(`- Algunos trámites: ${ejemplos.join('; ')}.`));
    assert.deepEqual(ejemplos.slice(0, TRAMITES_DESTACADOS.length), TRAMITES_DESTACADOS);
  });

  it('los destacados existen en la base y están publicados', async () => {
    const publicados = await prisma.tramite.findMany({ where: { publicado: true, nombre: { in: TRAMITES_DESTACADOS } }, select: { nombre: true } });
    assert.deepEqual(new Set(publicados.map((t) => t.nombre)), new Set(TRAMITES_DESTACADOS));
  });

  it('queda acotado', async () => {
    const { texto } = await obtenerResumenCatalogo();
    assert.ok(texto.length < 2500, `largo ${texto.length}`);
  });

  it('queda en memoria hasta que se limpia la caché', async () => {
    const primero = await obtenerResumenCatalogo();
    assert.equal(await obtenerResumenCatalogo(), primero);

    // Otros archivos de test publican trámites en paralelo: se comparan dos resúmenes armados
    // seguidos solo si el catálogo no cambió entre los dos.
    const contar = () => prisma.tramite.count({ where: { publicado: true } });
    let antes, uno, otro;
    for (let intento = 0; intento < 10; intento++) {
      antes = await contar();
      cache.limpiar();
      uno = await obtenerResumenCatalogo();
      cache.limpiar();
      otro = await obtenerResumenCatalogo();
      if (antes === (await contar())) break;
    }
    assert.notEqual(otro, uno);
    assert.deepEqual(otro, uno);
  });
});
