import { test } from "node:test";
import assert from "node:assert/strict";
import { conMensajeApi } from "./api.js";

const error400 = {
  isAxiosError: true,
  message: "Request failed with status code 400",
  response: { status: 400, data: { error: "La contraseña actual es incorrecta." } },
};

test("contraseña actual incorrecta (400): se rechaza con el mensaje del backend, no con el de axios", async () => {
  await assert.rejects(conMensajeApi(Promise.reject(error400), "No se pudo cambiar la contraseña."), (e) => {
    assert.equal(e.message, "La contraseña actual es incorrecta.");
    assert.equal(e.cause, error400);
    return true;
  });
});

test("conMensajeApi usa el texto de respaldo o el de conexión cuando el backend no manda mensaje", async () => {
  const sinMensaje = { isAxiosError: true, message: "Request failed with status code 500", response: { status: 500, data: {} } };
  await assert.rejects(conMensajeApi(Promise.reject(sinMensaje), "No se pudo cambiar la contraseña."), { message: "No se pudo cambiar la contraseña." });
  await assert.rejects(conMensajeApi(Promise.reject({ isAxiosError: true, message: "Network Error" })), { message: "No se pudo conectar con el servidor. Intentá nuevamente." });
});

test("conMensajeApi devuelve la respuesta cuando el pedido sale bien", async () => {
  assert.deepEqual(await conMensajeApi(Promise.resolve({ token: "t" })), { token: "t" });
});
