export function formatearCosto(costo: string | null, vacio = "—") {
  if (costo == null || costo === "") return vacio;
  const n = Number(costo);
  if (!Number.isFinite(n)) return vacio;
  return `$ ${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
}
