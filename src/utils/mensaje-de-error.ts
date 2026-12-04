export function mensajeDeError(error: unknown, mensajePorDefecto: string): string {
  if (error instanceof Error) {
    return error.message;
  }
  return mensajePorDefecto;
}
