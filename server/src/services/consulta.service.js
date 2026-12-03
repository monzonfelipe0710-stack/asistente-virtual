import crypto from 'node:crypto';
import prisma from '../config/prisma.js';
import { MOTIVOS_PREDEFINIDOS, OTRO_MOTIVO } from '../validators/consulta.validator.js';
import { SOLO_RESPUESTAS } from './tipo-consulta.js';

const sha256 = (texto) => crypto.createHash('sha256').update(texto).digest();

// Se comparan los hashes para que el tiempo no dependa del largo ni del contenido.
export const tokenCoincide = (recibido, guardado) =>
  typeof recibido === 'string' && typeof guardado === 'string'
  && crypto.timingSafeEqual(sha256(recibido), sha256(guardado));

export const buscarParaCalificar = (id) =>
  prisma.consulta.findUnique({
    where: { id },
    select: { usuarioId: true, calificarToken: true },
  });

// La fila queda para las métricas; solo se desvincula del historial de la persona.
export const quitarDelHistorial = async (id, usuarioId) => {
  const { count } = await prisma.consulta.updateMany({
    where: { id, usuarioId },
    data: { usuarioId: null },
  });
  return count === 1;
};

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ZONA_ARGENTINA = '-03:00';

// Una fecha sola es un día de Argentina; con hora y zona se respeta tal cual.
export const filtroFecha = (desde, hasta) => {
  const fecha = {};
  if (desde) fecha.gte = new Date(SOLO_FECHA.test(desde) ? `${desde}T00:00:00${ZONA_ARGENTINA}` : desde);
  if (hasta) fecha.lte = new Date(SOLO_FECHA.test(hasta) ? `${hasta}T23:59:59.999${ZONA_ARGENTINA}` : hasta);
  return fecha;
};

const normalizarMotivo = (motivo) => motivo.trim().toLowerCase();
const motivoCanonico = new Map(MOTIVOS_PREDEFINIDOS.map((m) => [normalizarMotivo(m), m]));

// Sin motivo = null o solo espacios. Así porMotivo + sinMotivo siempre suma noUtiles.
const agruparMotivos = (grupos) => {
  const conteo = new Map([...MOTIVOS_PREDEFINIDOS, OTRO_MOTIVO].map((m) => [m, 0]));
  let sinMotivo = 0;
  for (const g of grupos) {
    const normalizado = g.motivoCalificacion == null ? '' : normalizarMotivo(g.motivoCalificacion);
    if (normalizado === '') {
      sinMotivo += g._count._all;
      continue;
    }
    const motivo = motivoCanonico.get(normalizado) ?? OTRO_MOTIVO;
    conteo.set(motivo, conteo.get(motivo) + g._count._all);
  }
  return { porMotivo: [...conteo].map(([motivo, cantidad]) => ({ motivo, cantidad })), sinMotivo };
};

const whereCalificadas = ({ desde, hasta, tramiteId, calificacion, sectorIds }) => ({
  ...SOLO_RESPUESTAS,
  calificacion: calificacion ?? { not: null },
  fecha: filtroFecha(desde, hasta),
  ...(tramiteId && { tramiteId }),
  ...(sectorIds && { tramite: { sectorId: { in: sectorIds } } }),
});

const satisfaccionDe = (utiles, total) => (total > 0 ? Math.round((utiles * 1000) / total) / 10 : null);

const armarResumen = async (where) => {
  const [porCalificacion, motivos, topicos] = await Promise.all([
    prisma.consulta.groupBy({ by: ['calificacion'], where, _count: { _all: true } }),
    prisma.consulta.groupBy({
      by: ['motivoCalificacion'],
      where: { AND: [where, { calificacion: 0 }] },
      _count: { _all: true },
    }),
    prisma.consulta.groupBy({
      by: ['topico'],
      where: { AND: [where, { topico: { not: null } }] },
      _count: { _all: true },
      orderBy: [{ _count: { topico: 'desc' } }, { topico: 'asc' }],
    }),
  ]);

  const cantidad = (valor) => porCalificacion.find((g) => g.calificacion === valor)?._count._all ?? 0;
  const utiles = cantidad(1);
  const noUtiles = cantidad(0);
  const total = utiles + noUtiles;
  const { porMotivo, sinMotivo } = agruparMotivos(motivos);

  return {
    total,
    utiles,
    noUtiles,
    satisfaccion: satisfaccionDe(utiles, total),
    porMotivo,
    sinMotivo,
    porTopico: topicos.map((g) => ({ topico: g.topico, cantidad: g._count._all })),
  };
};

const CAMPOS_ITEM = {
  id: true, fecha: true, textoConsulta: true, respuesta: true,
  calificacion: true, motivoCalificacion: true, topico: true, tramiteId: true,
};
// Para el empleado: sin textos de consulta ni de respuesta.
const CAMPOS_ITEM_EMPLEADO = {
  id: true, fecha: true, calificacion: true, motivoCalificacion: true, tramite: { select: { id: true, nombre: true } },
};

// sectorIds null = sin restricción (SU). Nunca se devuelven usuarioId ni calificarToken.
export const listarCalificaciones = async ({ page, limit, vistaEmpleado = false, ...filtros }) => {
  const where = whereCalificadas(filtros);

  const [resumen, items] = await Promise.all([
    armarResumen(where),
    prisma.consulta.findMany({
      where,
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: vistaEmpleado ? CAMPOS_ITEM_EMPLEADO : CAMPOS_ITEM,
    }),
  ]);

  return { resumen, items, page, total: resumen.total };
};

// Solo agregados: sin textos de consultas ni respuestas.
export const resumenCalificaciones = async (filtros) => {
  const where = whereCalificadas(filtros);

  const [resumen, grupos] = await Promise.all([
    armarResumen(where),
    prisma.consulta.groupBy({ by: ['tramiteId', 'calificacion'], where, _count: { _all: true } }),
  ]);

  const porId = new Map();
  for (const g of grupos) {
    const fila = porId.get(g.tramiteId) ?? { tramiteId: g.tramiteId, utiles: 0, noUtiles: 0 };
    fila[g.calificacion === 1 ? 'utiles' : 'noUtiles'] += g._count._all;
    porId.set(g.tramiteId, fila);
  }
  const ids = [...porId.keys()].filter((id) => id !== null);
  const tramites = await prisma.tramite.findMany({ where: { id: { in: ids } }, select: { id: true, nombre: true } });
  const nombres = new Map(tramites.map((t) => [t.id, t.nombre]));

  const porTramite = [...porId.values()]
    .map((f) => {
      const total = f.utiles + f.noUtiles;
      return { ...f, nombre: nombres.get(f.tramiteId) ?? null, total, satisfaccion: satisfaccionDe(f.utiles, total) };
    })
    .sort((a, b) => b.total - a.total || (a.tramiteId ?? 0) - (b.tramiteId ?? 0));

  return {
    ...resumen,
    promedio: resumen.total > 0 ? Math.round((resumen.utiles * 1000) / resumen.total) / 1000 : null,
    porTramite,
  };
};

// Vista del empleado: solo cantidades de "no útil" por trámite, sin porcentajes ni textos.
export const quejasPorTramite = async (filtros) => {
  const grupos = await prisma.consulta.groupBy({
    by: ['tramiteId', 'motivoCalificacion'],
    where: whereCalificadas({ ...filtros, calificacion: 0 }),
    _count: { _all: true },
  });

  const porId = new Map();
  for (const g of grupos) {
    if (g.tramiteId === null) continue;
    porId.set(g.tramiteId, [...(porId.get(g.tramiteId) ?? []), g]);
  }
  const tramites = await prisma.tramite.findMany({ where: { id: { in: [...porId.keys()] } }, select: { id: true, nombre: true } });
  const nombres = new Map(tramites.map((t) => [t.id, t.nombre]));

  const porTramite = [...porId].map(([tramiteId, deTramite]) => ({
    tramiteId,
    nombre: nombres.get(tramiteId) ?? null,
    noUtiles: deTramite.reduce((acc, g) => acc + g._count._all, 0),
    ...agruparMotivos(deTramite),
  }));
  porTramite.sort((a, b) => b.noUtiles - a.noUtiles || a.tramiteId - b.tramiteId);
  return { porTramite };
};

// Solo califica si todavía no tiene calificación: dos pedidos simultáneos no se pisan.
export const guardarCalificacion = async (id, calificacion, motivo) => {
  const { count } = await prisma.consulta.updateMany({
    where: { id, calificacion: null },
    data: { calificacion, motivoCalificacion: motivo },
  });
  return count === 1;
};
