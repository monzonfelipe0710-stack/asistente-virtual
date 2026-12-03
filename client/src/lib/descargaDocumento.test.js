import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirDocumento, destinoDescarga } from "./descargaDocumento.js";

function ventanaFalsa({ bloqueada = false } = {}) {
  const abiertas = [];
  return {
    abiertas,
    open(url, destino, opciones) {
      if (bloqueada && url === "") return null;
      const nueva = { url, destino, opciones, cerrada: false, opener: "panel", location: { href: url }, close() { this.cerrada = true; } };
      abiertas.push(nueva);
      return nueva;
    },
  };
}

const urlPublica = (id) => `/api/documentos/${id}/descargar`;

test("destinoDescarga distingue enlace externo, publicado y borrador", () => {
  assert.deepEqual(destinoDescarga({ id: 1, urlExterna: "https://x.gob.ar/f.pdf" }, { publicado: false }), { tipo: "externo", url: "https://x.gob.ar/f.pdf" });
  assert.deepEqual(destinoDescarga({ id: 1, urlExterna: "javascript:alert(1)" }, { publicado: true }), { tipo: "invalido" });
  assert.deepEqual(destinoDescarga({ id: 1, urlExterna: null }, { publicado: true }), { tipo: "publica" });
  assert.deepEqual(destinoDescarga({ id: 1, urlExterna: null }, { publicado: false }), { tipo: "autenticada" });
});

test("el enlace externo se abre directo, sin pedir nada al backend", async () => {
  const ventana = ventanaFalsa();
  let pedidos = 0;
  await abrirDocumento(
    { tramiteId: 5, documento: { id: 9, urlExterna: "https://x.gob.ar/f.pdf" }, publicado: false },
    { urlPublica, urlAutenticada: async () => { pedidos++; }, ventana }
  );
  assert.equal(pedidos, 0);
  assert.equal(ventana.abiertas[0].url, "https://x.gob.ar/f.pdf");
});

test("un archivo de un trámite publicado usa la ruta pública", async () => {
  const ventana = ventanaFalsa();
  await abrirDocumento({ tramiteId: 5, documento: { id: 9 }, publicado: true }, { urlPublica, urlAutenticada: async () => assert.fail(), ventana });
  assert.equal(ventana.abiertas[0].url, "/api/documentos/9/descargar");
});

test("un archivo de un borrador pide la URL a la ruta autenticada y la abre en la pestaña ya abierta", async () => {
  const ventana = ventanaFalsa();
  const llamadas = [];
  await abrirDocumento(
    { tramiteId: 5, documento: { id: 9, urlExterna: null }, publicado: false },
    { urlPublica, urlAutenticada: async (t, d) => { llamadas.push([t, d]); return "https://r2.example/firmada"; }, ventana }
  );
  assert.deepEqual(llamadas, [[5, 9]]);
  assert.equal(ventana.abiertas.length, 1);
  assert.equal(ventana.abiertas[0].location.href, "https://r2.example/firmada");
  assert.equal(ventana.abiertas[0].opener, null);
});

test("si la ruta autenticada falla (404 de otro sector), cierra la pestaña y propaga el error", async () => {
  const ventana = ventanaFalsa();
  const error = Object.assign(new Error("Trámite no encontrado."), { response: { status: 404 } });
  await assert.rejects(
    abrirDocumento({ tramiteId: 5, documento: { id: 9 }, publicado: false }, { urlPublica, urlAutenticada: async () => { throw error; }, ventana }),
    error
  );
  assert.equal(ventana.abiertas[0].cerrada, true);
});

test("con la ventana bloqueada avisa sin pedir la URL", async () => {
  const ventana = ventanaFalsa({ bloqueada: true });
  await assert.rejects(
    abrirDocumento({ tramiteId: 5, documento: { id: 9 }, publicado: false }, { urlPublica, urlAutenticada: async () => assert.fail(), ventana }),
    /bloqueó la ventana/
  );
});
