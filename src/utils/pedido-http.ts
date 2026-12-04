export function armarEncabezados(cuerpo: unknown, token: string | null): Record<string, string> {
  const headers: Record<string, string> = {};
  const esArchivo = cuerpo instanceof FormData;
  if (cuerpo !== undefined && !esArchivo) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function armarCuerpo(cuerpo: unknown): FormData | string | undefined {
  if (cuerpo === undefined) {
    return undefined;
  }
  if (cuerpo instanceof FormData) {
    return cuerpo;
  }
  return JSON.stringify(cuerpo);
}
