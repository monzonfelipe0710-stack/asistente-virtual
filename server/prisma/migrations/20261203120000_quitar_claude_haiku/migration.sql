-- Escrita a mano e idempotente: se puede aplicar de nuevo sin error.
-- Claude Haiku 5.5 se evaluó (25 y 26-11-2026 y 01-12-2026) y no alcanzó el criterio: sale de la
-- lista de modelos del chat. Si quedó como modelo activo, vuelve al modelo por defecto. Las
-- consultas y la auditoría guardan el id como texto, sin clave foránea, y no se tocan.
UPDATE "configuracion_chat"
SET "modelo_activo_id" = (SELECT "id" FROM "modelo_chat" WHERE "es_por_defecto"), "actualizado_en" = now()
WHERE "modelo_activo_id" = 'claude-haiku-5-5'
  AND EXISTS (SELECT 1 FROM "modelo_chat" WHERE "es_por_defecto" AND "id" <> 'claude-haiku-5-5');

DELETE FROM "modelo_chat" WHERE "id" = 'claude-haiku-5-5' AND NOT "es_por_defecto";
