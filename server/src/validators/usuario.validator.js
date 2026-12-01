import { z } from 'zod';
import { EstadoUsuario, Genero } from '@prisma/client';
import { emailNormalizado } from './auth.validators.js';

const ESTADOS = Object.values(EstadoUsuario);
const GENEROS = Object.values(Genero);

export const filtroUsuariosSchema = z.object({
  estado: z
    .enum(ESTADOS, { error: () => `El estado debe ser uno de: ${ESTADOS.join(', ')}` })
    .optional(),
});

export const asignarSectoresSchema = z.object ({
  sectorIds: z.array(z.number().int().positive()),
});

// El padrón solo distingue M y F. Con X no hay contra qué cruzar el género, así que
// se pide el nombre y apellido para verificar la identidad; con M o F se ignoran.
export const GENEROS_PADRON = GENEROS.filter((g) => g !== 'X');

const registroBase = {
  dni: z.string().regex(/^\d{7,8}$/, 'El DNI debe tener 7 u 8 dígitos.'),
  email: emailNormalizado('El email no es válido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
};

const parteDelNombre = (campo) => {
  const obligatorio = `El ${campo} es obligatorio.`;
  return z.string(obligatorio).trim()
    .min(1, obligatorio)
    .max(60, `El ${campo} no puede superar los 60 caracteres.`)
    .regex(/^\p{L}[\p{L}\p{M}'’ .-]*$/u, `El ${campo} solo puede tener letras, espacios, apóstrofos, puntos y guiones.`);
};

// Con X siempre; con PADRON_MODO=desactivado, para cualquier género (no hay padrón del que sacarlos).
export const nombreYApellidoSchema = z.object({ nombre: parteDelNombre('nombre'), apellido: parteDelNombre('apellido') });

export const registroCiudadanoSchema = z.discriminatedUnion(
  'genero',
  [
    z.object({ ...registroBase, genero: z.enum(GENEROS_PADRON) }),
    z.object({ ...registroBase, genero: z.literal('X'), ...nombreYApellidoSchema.shape }),
  ],
  { error: (issue) => (issue.code === 'invalid_union' ? `El género debe ser uno de: ${GENEROS.join(', ')}` : undefined) },
);

export const crearEmpleadoSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio.'),
  email: emailNormalizado('El email no es válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  sectorIds: z.array(z.number().int().positive()).optional().default([]),
});