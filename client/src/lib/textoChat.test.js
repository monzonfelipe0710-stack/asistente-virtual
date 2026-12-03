import { test } from "node:test";
import assert from "node:assert/strict";
import { partirTextoEnLinea } from "./textoChat.js";

test("la fuente oficial que agrega el servidor se muestra como enlace con su nombre, sin corchetes", () => {
  const linea = "[Fuente oficial: Requisitos para obtener la Licencia Nacional de Conducir](https://formosatuciudad.gob.ar/requisitos-para-obtener-la-licencia-nacional-de-conducir)";
  assert.deepEqual(partirTextoEnLinea(linea), [
    {
      tipo: "enlace",
      texto: "Fuente oficial: Requisitos para obtener la Licencia Nacional de Conducir",
      url: "https://formosatuciudad.gob.ar/requisitos-para-obtener-la-licencia-nacional-de-conducir",
    },
  ]);
});

test("formulario con espacios codificados y paréntesis escapados en la URL, y corchetes escapados en el nombre", () => {
  const linea = "[Formulario: Requisitos \\[2026\\]](https://formosatuciudad.gob.ar/archivos/Requisitos%20para%20obtener%20%28modificado%29.docx)";
  assert.deepEqual(partirTextoEnLinea(linea), [
    { tipo: "enlace", texto: "Formulario: Requisitos [2026]", url: "https://formosatuciudad.gob.ar/archivos/Requisitos%20para%20obtener%20%28modificado%29.docx" },
  ]);
});

test("negritas, URL sueltas y texto siguen igual que antes", () => {
  assert.deepEqual(partirTextoEnLinea("El **costo** está en https://ejemplo.gob.ar/tramite."), [
    { tipo: "texto", texto: "El " },
    { tipo: "negrita", texto: "costo" },
    { tipo: "texto", texto: " está en " },
    { tipo: "enlace", texto: "https://ejemplo.gob.ar/tramite", url: "https://ejemplo.gob.ar/tramite" },
    { tipo: "texto", texto: "." },
  ]);
});

test("un enlace markdown que no es http(s) no se enlaza", () => {
  assert.deepEqual(partirTextoEnLinea("[clic](javascript:alert(1))"), [{ tipo: "texto", texto: "[clic](javascript:alert(1))" }]);
});
