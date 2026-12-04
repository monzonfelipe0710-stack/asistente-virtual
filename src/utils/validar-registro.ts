import type { RegistroCiudadanoDatos } from "@/types/api";
import type { RegisterInput } from "@/types/auth";
import { assertValidPassword, isValidEmail, normalizeEmail } from "@/utils/validaciones";

export const EXPRESION_DNI = /^\d{7,8}$/;
export const EXPRESION_NOMBRE = /^\p{L}[\p{L}\p{M}'’ .-]*$/u;

export function validarParteDelNombre(valor: string, campo: "nombre" | "apellido") {
  if (!valor) {
    throw new Error(`Ingresá tu ${campo}.`);
  }
  if (valor.length > 60) {
    throw new Error(`El ${campo} no puede superar los 60 caracteres.`);
  }
  if (!EXPRESION_NOMBRE.test(valor)) {
    throw new Error(
      `El ${campo} solo puede tener letras, espacios, apóstrofos, puntos y guiones, y empezar con una letra.`
    );
  }
}

export function validarRegistro(input: RegisterInput): RegistroCiudadanoDatos {
  const dni = (input.dni || "").trim();
  const email = normalizeEmail(input.email);
  if (!EXPRESION_DNI.test(dni)) {
    throw new Error("El DNI debe tener 7 u 8 dígitos.");
  }
  if (!input.genero) {
    throw new Error("Elegí el género que figura en tu DNI.");
  }

  const nombre = (input.nombre || "").trim();
  const apellido = (input.apellido || "").trim();
  validarParteDelNombre(nombre, "nombre");
  validarParteDelNombre(apellido, "apellido");

  const datos: RegistroCiudadanoDatos = {
    dni,
    genero: input.genero,
    email,
    password: input.password,
    nombre,
    apellido,
  };

  if (!isValidEmail(email)) {
    throw new Error("Ingresá un correo electrónico válido.");
  }
  assertValidPassword(input.password);
  return datos;
}
