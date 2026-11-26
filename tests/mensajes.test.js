// Pruebas de cómo traducimos los errores de Firebase (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { M, mensajeErrorAuth, mensajeErrorFirestore } from '../src/validation/mensajes.js';

test('correo o clave mal: un solo mensaje que no revela cuál falló', () => {
  for (const c of ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email']) {
    assert.equal(mensajeErrorAuth(c), M.loginGenerico);
  }
});
test('sin conexión', () => assert.equal(mensajeErrorAuth('auth/network-request-failed'), M.sinConexion));
test('demasiados intentos', () => assert.equal(mensajeErrorAuth('auth/too-many-requests'), M.muchosIntentos));
test('correo ya registrado', () => assert.equal(mensajeErrorAuth('auth/email-already-in-use'), M.correoEnUso));
test('error desconocido de auth', () => assert.equal(mensajeErrorAuth('auth/algo-raro'), M.servicioCaido));
test('error sin código', () => assert.equal(mensajeErrorAuth(undefined), M.servicioCaido));

test('firestore sin permiso', () => assert.equal(mensajeErrorFirestore('permission-denied'), M.sinPermiso));
test('firestore caído', () => assert.equal(mensajeErrorFirestore('unavailable'), M.sinConexion));
test('firestore tardó demasiado', () => assert.equal(mensajeErrorFirestore('deadline-exceeded'), M.sinConexion));
test('firestore error desconocido', () => assert.equal(mensajeErrorFirestore('internal'), M.servicioCaido));
test('el mensaje del año lleva el máximo', () => assert.equal(M.anioRango(2027), 'El año va de 1980 a 2027'));
test('patente repetida nombra la patente y avisa de los dados de baja', () => {
  const texto = M.patenteRepetida('AB123CD');
  assert.match(texto, /AB123CD/);
  assert.match(texto, /Fuera de servicio/i);
});
