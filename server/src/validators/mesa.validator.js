import { z } from 'zod';
import { TOPES_CAMPOS } from '../services/sanitizacion.service.js';
import { textoExterno } from './texto.js';

const nombre = textoExterno({ tope: TOPES_CAMPOS.mesa, vacio: 'El nombre es obligatorio.' });
const direccion = textoExterno({ tope: TOPES_CAMPOS.mesa });
const localidad = textoExterno({ tope: TOPES_CAMPOS.localidad });

// Los formatos admiten todo lo que hoy trae el catálogo importado ("(54) 0370 - 4426000 / Int. 268",
// "Consultas Whatsapp: 3704-000472").
const horario = textoExterno({ tope: 150, vacio: 'El horario no puede quedar vacío.', largo: 'El horario no puede superar los 150 caracteres.' })
  .refine((valor) => /\d/.test(valor), 'El horario tiene que incluir al menos una hora (por ejemplo, "Lunes a viernes de 7 a 13").');
const telefono = textoExterno({ tope: 80, vacio: 'El teléfono no puede quedar vacío.', largo: 'El teléfono no puede superar los 80 caracteres.' })
  .refine((valor) => /^[\p{L}\d\s+()\-/.:,]+$/u.test(valor), 'El teléfono solo puede tener números, letras, espacios y los signos + ( ) - / . : ,')
  .refine((valor) => (valor.match(/\d/g) ?? []).length >= 6, 'El teléfono tiene que tener al menos 6 dígitos.');
const email = textoExterno({ tope: 120, vacio: 'El email no puede quedar vacío.', largo: 'El email no puede superar los 120 caracteres.' })
  .refine((valor) => z.email().safeParse(valor).success, 'El email no es válido.');

export const crearMesaSchema = z.object({
  nombre,
  direccion: direccion.optional(),
  localidad: localidad.optional(),
  horario: horario.optional(),
  telefono: telefono.optional(),
  email: email.optional(),
  esGeneral: z.boolean().optional().default(false),
  sectorId: z.number().int().positive().nullable().optional(),
});

export const actualizarMesaSchema = z.object({
  nombre: nombre.optional(),
  direccion: direccion.optional(),
  localidad: localidad.optional(),
  horario: horario.optional(),
  telefono: telefono.optional(),
  email: email.optional(),
  esGeneral: z.boolean().optional(),
  sectorId: z.number().int().positive().nullable().optional(),
});

// El empleado solo corrige los datos de contacto; el resto de los campos se descarta.
export const actualizarMesaEmpleadoSchema = z.object({
  horario: horario.optional(),
  telefono: telefono.optional(),
  email: email.optional(),
});
