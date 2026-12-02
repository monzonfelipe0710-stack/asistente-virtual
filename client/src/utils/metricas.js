export function agruparQuejasPorMotivo(porTramite = []) {
  const cantidades = new Map();
  for (const tramite of porTramite) {
    for (const item of tramite.porMotivo || []) {
      cantidades.set(item.motivo, (cantidades.get(item.motivo) || 0) + item.cantidad);
    }
  }
  return [...cantidades].map(([motivo, cantidad]) => ({ motivo, cantidad }));
}
