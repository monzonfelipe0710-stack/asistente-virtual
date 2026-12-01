// Perfil de Claude Haiku 5.5 (docs de Anthropic, 25-11-2026 y 01-12-2026): piensa por defecto con
// effort medium; thinking disabled solo hasta effort high; temperature, top_p y top_k dan 400.
export default {
  modeloApi: 'claude-haiku-5-5',
  porDefecto: 'sin-razonamiento',
  configuraciones: {
    'sin-razonamiento': { thinking: { type: 'disabled' }, effort: 'low' },
    'razonamiento-bajo': { thinking: { type: 'adaptive' }, effort: 'low', maxTokens: 4000 },
  },
  // El tope del tipeo es justo para el texto corregido: con pensamiento se lo comería.
  tipeo: { thinking: { type: 'disabled' }, effort: 'low' },
};
