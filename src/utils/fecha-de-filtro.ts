const FORMATO_DE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function esFechaValida(texto: string) {
  if (!FORMATO_DE_FECHA.test(texto)) return false;
  const anio = Number(texto.slice(0, 4));
  const mes = Number(texto.slice(5, 7));
  const dia = Number(texto.slice(8, 10));
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

export function formatearFecha(texto: string) {
  const numeros = texto.replace(/\D/g, "").slice(0, 8);
  if (numeros.length <= 4) return numeros;
  if (numeros.length <= 6) return `${numeros.slice(0, 4)}-${numeros.slice(4)}`;
  return `${numeros.slice(0, 4)}-${numeros.slice(4, 6)}-${numeros.slice(6)}`;
}
