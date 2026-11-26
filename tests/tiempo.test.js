// Pruebas del tiempo límite para cuando no hay conexión (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { conTiempoLimite } from '../src/utils/tiempo.js';
import { M, mensajeErrorFirestore } from '../src/validation/mensajes.js';

test('si la operación nunca termina, corta con el código sin-respuesta', async () => {
  const nunca = new Promise(() => {});
  await assert.rejects(conTiempoLimite(nunca, 20), (e) => e.code === 'sin-respuesta');
});
test('si la operación termina a tiempo, devuelve su resultado', async () => {
  assert.equal(await conTiempoLimite(Promise.resolve('ok'), 1000), 'ok');
});
test('si la operación falla a tiempo, deja pasar su error', async () => {
  const falla = Promise.reject(Object.assign(new Error('x'), { code: 'permission-denied' }));
  await assert.rejects(conTiempoLimite(falla, 1000), (e) => e.code === 'permission-denied');
});
test('el mensaje de sin respuesta avisa que se guarda después', () =>
  assert.equal(mensajeErrorFirestore('sin-respuesta'), M.sinRespuesta));
