import { test } from "node:test";
import assert from "node:assert/strict";
import { construirHistorial, tipoDeRespuesta, LIMITES_HISTORIAL } from "./historialChat.js";

const usuario = (id, text, extra = {}) => ({ id, type: "user", text, ...extra });
const bot = (id, text, extra = {}) => ({ id, type: "bot", text, ...extra });

test("manda rol, texto y el tipo de las respuestas del asistente, con la pregunta actual al final", () => {
  const historial = construirHistorial(
    [usuario("u1", "licencia de conducir"), bot("b1", "¿Cuál necesitás?", { tipo: "aclaracion", consultaId: null })],
    { textoActual: "ok" }
  );
  assert.deepEqual(historial, [
    { rol: "usuario", texto: "licencia de conducir" },
    { rol: "asistente", texto: "¿Cuál necesitás?", tipo: "aclaracion" },
    { rol: "usuario", texto: "ok" },
  ]);
});

test("deja afuera los mensajes locales del bot (sin tipo), el wizard y los vacíos", () => {
  const historial = construirHistorial(
    [
      usuario("u1", "hola"),
      bot("b1", "El asistente no está disponible en este momento."),
      bot("b2", "¿Tenés el DNI?", { localWizardPrompt: true }),
      usuario("u2", "Sí, lo tengo", { localWizardPrompt: true }),
      bot("b3", "   ", { tipo: "respuesta" }),
      bot("b4", "Respuesta", { tipo: "desconocido" }),
    ],
    { textoActual: "dni" }
  );
  assert.deepEqual(historial, [
    { rol: "usuario", texto: "hola" },
    { rol: "usuario", texto: "dni" },
  ]);
});

test("no duplica la pregunta actual si ya está en el estado", () => {
  const historial = construirHistorial([usuario("u1", "pasaporte")], { textoActual: "pasaporte", idActual: "u1" });
  assert.deepEqual(historial, [{ rol: "usuario", texto: "pasaporte" }]);
});

test("respeta el máximo de mensajes y termina siempre en la pregunta actual", () => {
  const mensajes = Array.from({ length: 30 }, (_, i) =>
    i % 2 === 0 ? usuario(`u${i}`, `pregunta ${i}`) : bot(`b${i}`, `respuesta ${i}`, { tipo: "respuesta" })
  );
  const historial = construirHistorial(mensajes, { textoActual: "última" });
  assert.equal(historial.length, LIMITES_HISTORIAL.mensajes);
  assert.deepEqual(historial.at(-1), { rol: "usuario", texto: "última" });
});

test("recorta los textos al largo que acepta el backend", () => {
  const historial = construirHistorial(
    [usuario("u1", "a".repeat(800)), bot("b1", "b".repeat(7000), { tipo: "respuesta" })],
    { textoActual: "c".repeat(600) }
  );
  assert.equal(historial[0].texto.length, LIMITES_HISTORIAL.usuario);
  assert.equal(historial[1].texto.length, LIMITES_HISTORIAL.asistente);
  assert.equal(historial[2].texto.length, LIMITES_HISTORIAL.usuario);
});

test("sin pregunta actual no arma historial", () => {
  assert.deepEqual(construirHistorial([usuario("u1", "hola")], { textoActual: "  " }), []);
});

test("tipoDeRespuesta lee tipo de POST /api/chat y tipoRespuesta del evento fin", () => {
  assert.equal(tipoDeRespuesta({ tipo: "aclaracion" }), "aclaracion");
  assert.equal(tipoDeRespuesta({ tipo: "respuesta" }), "respuesta");
  assert.equal(tipoDeRespuesta({ tipo: "fin", tipoRespuesta: "aclaracion" }), "aclaracion");
  assert.equal(tipoDeRespuesta({ tipo: "otro" }), null);
  assert.equal(tipoDeRespuesta(null), null);
});
