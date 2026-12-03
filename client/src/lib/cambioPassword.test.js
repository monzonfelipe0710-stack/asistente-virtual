import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RUTA_CAMBIO_PASSWORD,
  destinoTrasLogin,
  inicioSegunRol,
  manejarErrorHttp,
  redireccionPorCambioPassword,
  requiereCambioPassword,
} from "./cambioPassword.js";
import { api, setPasswordChangeHandler, setUnauthorizedHandler } from "./api.js";

const error403 = (extra = {}) => ({ response: { status: 403, data: { error: "x", codigo: "PASSWORD_CHANGE_REQUIRED" } }, config: {}, ...extra });

test("requiereCambioPassword solo con 403 y el código del backend", () => {
  assert.equal(requiereCambioPassword(error403()), true);
  assert.equal(requiereCambioPassword({ response: { status: 403, data: { error: "Sin permiso" } } }), false);
  assert.equal(requiereCambioPassword({ response: { status: 401, data: { codigo: "PASSWORD_CHANGE_REQUIRED" } } }), false);
  assert.equal(requiereCambioPassword(new Error("red")), false);
});

test("inicioSegunRol: el personal va al panel y el resto al inicio", () => {
  assert.equal(inicioSegunRol("SUPERUSUARIO"), "/admin");
  assert.equal(inicioSegunRol("ADMINISTRADOR"), "/admin");
  assert.equal(inicioSegunRol("CIUDADANO"), "/");
  assert.equal(inicioSegunRol(undefined), "/");
});

test("con el cambio pendiente, toda ruta lleva a la pantalla de cambio", () => {
  const usuario = { rol: "ADMINISTRADOR", debeCambiarPassword: true };
  for (const pathname of ["/admin", "/admin/tramites", "/", "/perfil", "/login"]) {
    assert.equal(redireccionPorCambioPassword({ usuario, pathname }), RUTA_CAMBIO_PASSWORD);
  }
  assert.equal(redireccionPorCambioPassword({ usuario, pathname: RUTA_CAMBIO_PASSWORD }), null);
});

test("sin cambio pendiente, la pantalla de cambio manda al inicio del rol o al login", () => {
  assert.equal(redireccionPorCambioPassword({ usuario: { rol: "SUPERUSUARIO", debeCambiarPassword: false }, pathname: RUTA_CAMBIO_PASSWORD }), "/admin");
  assert.equal(redireccionPorCambioPassword({ usuario: { rol: "CIUDADANO" }, pathname: RUTA_CAMBIO_PASSWORD }), "/");
  assert.equal(redireccionPorCambioPassword({ usuario: null, pathname: RUTA_CAMBIO_PASSWORD }), "/login");
  assert.equal(redireccionPorCambioPassword({ usuario: { rol: "ADMINISTRADOR" }, pathname: "/admin" }), null);
  assert.equal(redireccionPorCambioPassword({ usuario: null, pathname: "/chat" }), null);
});

test("destinoTrasLogin: el cambio pendiente manda sobre la página de origen", () => {
  assert.equal(destinoTrasLogin({ debeCambiarPassword: true }, "/admin/mesas"), RUTA_CAMBIO_PASSWORD);
  assert.equal(destinoTrasLogin({ debeCambiarPassword: false }, "/admin/mesas"), "/admin/mesas");
  assert.equal(destinoTrasLogin({}, ""), "/");
});

test("manejarErrorHttp elige el handler y respeta skipAuthHandler", () => {
  const llamadas = [];
  const handlers = { alNoAutorizado: () => llamadas.push("401"), alCambioPendiente: () => llamadas.push("cambio") };
  manejarErrorHttp({ response: { status: 401 }, config: {} }, handlers);
  manejarErrorHttp(error403(), handlers);
  manejarErrorHttp({ response: { status: 403, data: { error: "Sin permiso" } }, config: {} }, handlers);
  manejarErrorHttp(error403({ config: { skipAuthHandler: true } }), handlers);
  manejarErrorHttp({ response: { status: 500 }, config: {} }, handlers);
  assert.deepEqual(llamadas, ["401", "cambio"]);
});

test("el interceptor de respuestas de axios llama al handler del cambio y rechaza igual", async () => {
  const llamadas = [];
  setPasswordChangeHandler(() => llamadas.push("cambio"));
  setUnauthorizedHandler(() => llamadas.push("401"));
  const rechazar = api.interceptors.response.handlers.at(-1).rejected;
  const error = error403();
  await assert.rejects(rechazar(error), (e) => e === error);
  await assert.rejects(rechazar({ response: { status: 401 }, config: {} }));
  await assert.rejects(rechazar(error403({ config: { skipAuthHandler: true } })));
  assert.deepEqual(llamadas, ["cambio", "401"]);
  setPasswordChangeHandler(null);
  setUnauthorizedHandler(null);
});
