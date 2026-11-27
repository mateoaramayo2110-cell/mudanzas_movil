// Pruebas de cuándo un campo se pinta de rojo, de verde o queda normal (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoCampo } from '../src/validation/estadoCampo.js';

test('mientras no lo tocaste y está vacío no muestra el error', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: false, valor: '' }), 'neutro'));

test('si ya escribiste algo inválido, muestra error mientras escribís', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: false, valor: 'a' }), 'error'));
test('si saliste del campo con error, rojo', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: true, enviado: false, valor: 'a' }), 'error'));
test('si tocaste el botón, rojo aunque no hayas entrado al campo', () =>
  assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: true, valor: '' }), 'error'));
test('tocado y bien escrito, verde', () =>
  assert.equal(estadoCampo({ error: null, tocado: true, enviado: false, valor: 'a' }), 'ok'));
test('un opcional vacío sin error queda normal', () =>
  assert.equal(estadoCampo({ error: null, tocado: true, enviado: true, valor: '' }), 'neutro'));
test('sin tocar y bien escrito queda neutro por defecto', () =>
  assert.equal(estadoCampo({ error: null, tocado: false, enviado: false, valor: 'a' }), 'neutro'));

test('sin tocar y bien escrito se muestra ok cuando okInmediato es true', () =>
  assert.equal(estadoCampo({ error: null, tocado: false, enviado: false, valor: 'a', okInmediato: true }), 'ok'));

test('no muestra ok cuando mostrarOk es false', () =>
  assert.equal(estadoCampo({ error: null, tocado: true, enviado: true, valor: 'a', okInmediato: true, mostrarOk: false }), 'neutro'));
