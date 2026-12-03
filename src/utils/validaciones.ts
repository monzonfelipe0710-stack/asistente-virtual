const EXPRESION_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  const texto = email || "";
  return texto.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const texto = email || "";
  return EXPRESION_EMAIL.test(texto.trim());
}

export function assertValidPassword(password: string): void {
  if (!password || password.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres.");
  }
}
