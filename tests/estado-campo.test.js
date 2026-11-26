// Pruebas de cuándo un campo se pinta de rojo, de verde o queda normal (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoCampo } from '../src/validation/estadoCampo.js';

test('mientras no lo tocaste no muestra el error', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: false, valor: '' }), 'neutro'));
test('si saliste del campo con error, rojo', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: true, enviado: false, valor: 'a' }), 'error'));
test('si tocaste el botón, rojo aunque no hayas entrado al campo', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: true, valor: '' }), 'error'));
test('tocado y bien escrito, verde', () =>
  assert.equal(estadoCampo({ error: null, tocado: true, enviado: false, valor: 'a' }), 'ok'));
test('un opcional vacío sin error queda normal', () =>
  assert.equal(estadoCampo({ error: null, tocado: true, enviado: true, valor: '' }), 'neutro'));
test('sin tocar y bien escrito queda normal', () =>
  assert.equal(estadoCampo({ error: null, tocado: false, enviado: false, valor: 'a' }), 'neutro'));
