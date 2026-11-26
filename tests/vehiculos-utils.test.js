// Pruebas de las funciones de ayuda de la lista de vehículos (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { filtrarVehiculos, formatearCapacidad, formatearKilometraje, fotoDemasiadoGrande, mismosDatos } from '../src/utils/vehiculos.js';

const lista = [
  { patente: 'AB123CD', marcaModelo: 'Ford Transit', estado: 'Disponible' },
  { patente: 'ABC123', marcaModelo: 'Iveco Daily', estado: 'En Viaje' },
  { patente: 'XY999ZZ', marcaModelo: 'Mercedes-Benz Sprinter', estado: 'Fuera de Servicio' },
  { patente: 'AC456DE', marcaModelo: 'Camión Liviano Citroën', estado: 'En Mantenimiento' },
];

test('activos deja afuera los fuera de servicio', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: '', filtro: 'activos' }).map(v => v.patente), ['AB123CD', 'ABC123', 'AC456DE']));
test('filtrar por un estado', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: '', filtro: 'Fuera de Servicio' }).map(v => v.patente), ['XY999ZZ']));
test('busca por modelo sin importar mayúsculas', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: 'transit', filtro: 'activos' }).map(v => v.patente), ['AB123CD']));
test('busca por modelo con guiones o puntos sin importar separadores', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: 'Mercedes-Benz', filtro: 'Fuera de Servicio' }).map(v => v.patente), ['XY999ZZ']));
test('busca por modelo ignorando tildes y diéresis', () => {
  assert.deepEqual(filtrarVehiculos(lista, { texto: 'citroen', filtro: 'activos' }).map(v => v.patente), ['AC456DE']);
  assert.deepEqual(filtrarVehiculos(lista, { texto: 'camion liviano', filtro: 'activos' }).map(v => v.patente), ['AC456DE']);
});
test('busca por patente con espacios o minúsculas', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: ' abc ', filtro: 'activos' }).map(v => v.patente), ['ABC123']));
test('si no coincide nada, lista vacía', () =>
  assert.deepEqual(filtrarVehiculos(lista, { texto: 'scania', filtro: 'activos' }), []));

test('formato de capacidad con miles', () => assert.equal(formatearCapacidad(1500, 12), '1.500 kg · 12 m³'));
test('formato de capacidad con decimales', () => assert.equal(formatearCapacidad(40000, 12.5), '40.000 kg · 12,5 m³'));
test('formato de kilometraje con miles y cero', () => {
  assert.equal(formatearKilometraje(85000), '85.000 km');
  assert.equal(formatearKilometraje(0), '0 km');
});

test('foto muy grande', () => assert.equal(fotoDemasiadoGrande('data:image/jpeg;base64,' + 'A'.repeat(900001)), true));
test('foto normal', () => assert.equal(fotoDemasiadoGrande('data:image/jpeg;base64,' + 'A'.repeat(100000)), false));

// ---------- pasar del formulario a lo que se guarda, y al revés ----------
import { armarVehiculo, vehiculoAFormulario } from '../src/utils/vehiculos.js';

test('armarVehiculo normaliza, convierte números y saca opcionales vacíos', () => {
  assert.deepEqual(armarVehiculo({
    patente: ' ab-123 cd ', marcaModelo: '  Ford Transit ', tipo: 'Furgón Urbano', estado: 'Disponible',
    capacidadKg: '1.500', capacidadM3: '12,5', anio: '', kilometraje: '85.000', observaciones: '   ', foto: null,
  }), {
    patente: 'AB123CD', marcaModelo: 'Ford Transit', tipo: 'Furgón Urbano', estado: 'Disponible',
    capacidadKg: 1500, capacidadM3: 12.5, kilometraje: 85000,
  });
});
test('armarVehiculo guarda la foto y las observaciones si están', () => {
  const v = armarVehiculo({
    patente: 'ABC123', marcaModelo: 'Iveco', tipo: 'Camión Liviano', estado: 'En Viaje',
    capacidadKg: '3000', capacidadM3: '20', anio: '2020', kilometraje: '', observaciones: ' Frenos nuevos ', foto: 'data:x',
  });
  assert.equal(v.anio, 2020);
  assert.equal(v.observaciones, 'Frenos nuevos');
  assert.equal(v.foto, 'data:x');
  assert.equal('kilometraje' in v, false);
});
test('vehiculoAFormulario pasa los números a texto y completa lo que falta', () => {
  assert.deepEqual(vehiculoAFormulario({
    patente: 'AB123CD', marcaModelo: 'Ford Transit', tipo: 'Furgón Urbano', estado: 'Disponible',
    capacidadKg: 1500, capacidadM3: 12.5,
  }), {
    patente: 'AB123CD', marcaModelo: 'Ford Transit', tipo: 'Furgón Urbano', estado: 'Disponible',
    capacidadKg: '1500', capacidadM3: '12,5', anio: '', kilometraje: '', observaciones: '', foto: null,
  });
});

test('mismosDatos: iguales campo por campo', () =>
  assert.equal(mismosDatos({ a: '1', foto: 'data:x' }, { a: '1', foto: 'data:x' }), true));
test('mismosDatos: un campo distinto', () =>
  assert.equal(mismosDatos({ a: '1', foto: null }, { a: '2', foto: null }), false));
test('mismosDatos: foto agregada', () =>
  assert.equal(mismosDatos({ a: '1', foto: 'data:x' }, { a: '1', foto: null }), false));
