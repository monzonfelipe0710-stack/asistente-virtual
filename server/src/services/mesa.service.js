import prisma from '../config/prisma.js';
import * as cache from './cache.service.js';

export const listarMesas = async () => {
  return prisma.mesaEntrada.findMany({
    orderBy: { nombre: 'asc' },
    include: { sector: { select: { id: true, nombre: true } } },
  });
};

export const obtenerMesa = async (id) => {
  return prisma.mesaEntrada.findUnique({
    where: { id },
    include: { sector: { select: { id: true, nombre: true } } },
  });
};

export const crearMesa = async (datos) => {
  return prisma.mesaEntrada.create({ data: datos });
};

export const actualizarMesa = async (id, datos) => {
  const mesa = await prisma.mesaEntrada.update({ where: { id }, data: datos });
  cache.limpiar();
  return mesa;
};

export const eliminarMesa = async (id) => {
  const mesa = await prisma.mesaEntrada.delete({ where: { id } });
  cache.limpiar();
  return mesa;
};

export const sectorExiste = async (sectorId) => {
  return (await prisma.sector.count({ where: { id: sectorId } })) > 0;
};

export const contarTramitesDeMesa = async (id) => {
  return prisma.tramiteMesa.count({ where: { mesaId: id } });
};

// La que un empleado de su sector puede editar: con sector, no general y sin trámites de otro sector.
export const mesaDeUnSoloSector = async (id) => {
  const mesa = await prisma.mesaEntrada.findUnique({ where: { id } });
  if (!mesa || mesa.sectorId === null || mesa.esGeneral) return null;
  const deOtroSector = await prisma.tramiteMesa.count({ where: { mesaId: id, tramite: { sectorId: { not: mesa.sectorId } } } });
  return deOtroSector === 0 ? mesa : null;
};

export const mesasValidasParaSector = async (mesaIds, sectorId) => {
  const ids = [...new Set(mesaIds)];
  if (ids.length === 0) return true;
  const validas = await prisma.mesaEntrada.count({
    where: { id: { in: ids }, OR: [{ esGeneral: true }, { sectorId }] },
  });
  return validas === ids.length;
};
