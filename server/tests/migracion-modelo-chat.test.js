import './helpers/base-de-prueba.js';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const { MODELOS_DEL_CATALOGO, modeloDelCatalogo } = await import('../src/config/modelos-chat.js');

const SERVIDOR = fileURLToPath(new URL('..', import.meta.url));
const MIGRACION = fileURLToPath(new URL('../prisma/migrations/20261117120000_selector_modelo_chat/migration.sql', import.meta.url));
const esTemporal = /@(localhost|127\.0\.0\.1):55432\//.test(process.env.DATABASE_URL ?? '');

// Reaplicar la migración toma locks exclusivos: se hace en una base propia del mismo contenedor, no
// en la que comparten los demás archivos que corren en paralelo.
const NOMBRE = `migracion_modelo_chat_${process.pid}`;
const URL_AISLADA = (() => {
  const u = new URL(process.env.DATABASE_URL ?? 'postgresql://x@localhost:55432/postgres');
  u.pathname = `/${NOMBRE}`;
  return u.toString();
})();
const compartida = new PrismaClient();
const prisma = new PrismaClient({ datasources: { db: { url: URL_AISLADA } } });

const cliPrisma = (...args) =>
  spawnSync(process.execPath, ['node_modules/prisma/build/index.js', ...args], { cwd: SERVIDOR, encoding: 'utf8', env: { ...process.env, DATABASE_URL: URL_AISLADA } });
const aplicar = () => cliPrisma('db', 'execute', '--file', MIGRACION, '--url', URL_AISLADA);

describe('migración del selector de modelo', { skip: !esTemporal && 'solo contra la base temporal de Docker' }, () => {
  before(async () => {
    await compartida.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${NOMBRE}" WITH (FORCE)`);
    await compartida.$executeRawUnsafe(`CREATE DATABASE "${NOMBRE}"`);
    const r = cliPrisma('migrate', 'deploy');
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  });
  after(async () => {
    await prisma.$disconnect();
    await compartida.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${NOMBRE}" WITH (FORCE)`);
    await compartida.$disconnect();
  });

  it('se aplica dos veces seguidas sin error y no duplica nada', () => {
    for (let i = 0; i < 2; i++) {
      const r = aplicar();
      assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    }
  });

  it('deja una sola fila de configuración, un solo modelo por defecto y la columna consultas.modelo', async () => {
    assert.equal(await prisma.configuracionChat.count(), 1);
    const porDefecto = await prisma.modeloChat.findMany({ where: { esPorDefecto: true }, select: { id: true } });
    assert.deepEqual(porDefecto, [{ id: 'gpt-4o-mini' }]);
    const [{ n }] = await prisma.$queryRaw`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'consultas' AND column_name = 'modelo' AND is_nullable = 'YES'`;
    assert.equal(n, 1);
  });

  it('el seed coincide con el catálogo: solo gpt-4o-mini habilitado al principio', async () => {
    const filas = await prisma.modeloChat.findMany({ where: { id: { in: MODELOS_DEL_CATALOGO.map((m) => m.id) } } });
    assert.equal(filas.length, MODELOS_DEL_CATALOGO.length);
    for (const f of filas) {
      const m = modeloDelCatalogo(f.id);
      assert.deepEqual(
        { proveedor: f.proveedor, modeloApi: f.modeloApi, nombre: f.nombreVisible, parametros: f.parametros, precios: f.precios },
        { proveedor: m.proveedor, modeloApi: m.modeloApi, nombre: m.nombre, parametros: m.parametros, precios: m.precios },
        f.id,
      );
    }
    assert.deepEqual(MODELOS_DEL_CATALOGO.filter((m) => m.habilitado).map((m) => m.id), ['gpt-4o-mini']);
    assert.deepEqual(filas.filter((f) => f.habilitado).map((f) => f.id), ['gpt-4o-mini']);
  });

  it('el CHECK rechaza un proveedor fuera de la lista y una segunda fila de configuración', async () => {
    await assert.rejects(prisma.$executeRaw`INSERT INTO modelo_chat (id, proveedor, modelo_api, nombre_visible) VALUES ('x-prueba-check', 'otro', 'x', 'x')`);
    await assert.rejects(prisma.$executeRaw`INSERT INTO configuracion_chat (id, modelo_activo_id) VALUES (2, 'gpt-4o-mini')`);
  });
});
