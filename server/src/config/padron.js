// PADRON_MODO: "obligatorio" (por defecto) verifica la identidad contra el padrón de turnos;
// "desactivado" no lo consulta y guarda el nombre y apellido tipeados. Solo para desarrollo y demos.
export const MODOS_PADRON = ['obligatorio', 'desactivado'];

export const modoPadron = () => {
  const modo = process.env.PADRON_MODO?.trim() || 'obligatorio';
  if (!MODOS_PADRON.includes(modo)) {
    throw new Error(`PADRON_MODO debe ser uno de: ${MODOS_PADRON.join(', ')}.`);
  }
  return modo;
};
