// Pruebas de las reglas de validación (se corren con: npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validarCorreo, sugerirCorreo, validarNombre, validarTelefono, requisitosClave, validarClave,
  validarConfirmacion, validarClaveLogin, normalizarPatente, validarPatente,
  leerNumero, validarVehiculo, validarRegistro, validarLogin,
  TIPOS_VEHICULO, ESTADOS_VEHICULO,
} from '../src/validation/reglas.js';
import { M } from '../src/validation/mensajes.js';

// ---------- correo ----------
test('correo válido aunque tenga mayúsculas (se convierte a minúsculas al validar)', () =>
  assert.equal(validarCorreo('Juan.Perez@Gmail.com'), null));
test('correo vacío', () => assert.equal(validarCorreo(''), M.correoVacio));
test('correo solo espacios cuenta como vacío', () => assert.equal(validarCorreo('   '), M.correoVacio));
test('correo no permite espacios al inicio o final', () => assert.equal(validarCorreo(' juan@gmail.com '), M.correoEspacios));
test('correo con espacio en el medio', () => assert.equal(validarCorreo('juan perez@gmail.com'), M.correoEspacios));
test('correo sin extensión', () => assert.equal(validarCorreo('juan@gmail'), M.correoFormato));
test('correo sin arroba', () => assert.equal(validarCorreo('juangmail.com'), M.correoFormato));

// ---------- sugerencias de correo ----------
test('sugiere gmail', () => assert.equal(sugerirCorreo('juan@gmial.com'), 'juan@gmail.com'));
test('sugiere hotmail', () => assert.equal(sugerirCorreo('ana@hotmial.com'), 'ana@hotmail.com'));
test('sugiere .com cuando escriben .con', () => assert.equal(sugerirCorreo('ana@hotmail.con'), 'ana@hotmail.com'));
test('sugiere outlook', () => assert.equal(sugerirCorreo('pepe@outlok.com'), 'pepe@outlook.com'));
test('sin sugerencia si está bien', () => assert.equal(sugerirCorreo('juan@gmail.com'), null));
test('sin sugerencia con mayúsculas bien escritas', () => assert.equal(sugerirCorreo('Juan@Gmail.com'), null));
test('sin sugerencia para un dominio desconocido', () => assert.equal(sugerirCorreo('rrhh@empresa.com.ar'), null));
test('sin sugerencia si todavía no hay arroba', () => assert.equal(sugerirCorreo('juan'), null));

// ---------- nombre y apellido ----------
test('nombre con tildes, espacio y guión', () => assert.equal(validarNombre('María-José', 'nombre'), null));
test('apellido compuesto con ñ y guión', () => assert.equal(validarNombre('Pérez-Ñúñez', 'apellido'), null));
test('nombre vacío', () => assert.equal(validarNombre('  ', 'nombre'), M.nombreVacio));
test('apellido vacío', () => assert.equal(validarNombre('', 'apellido'), M.apellidoVacio));
test('nombre con número', () => assert.equal(validarNombre('Jos3', 'nombre'), M.soloLetras));
test('nombre con caracteres especiales (@, #, $)', () => {
  assert.equal(validarNombre('Juan@', 'nombre'), M.soloLetras);
  assert.equal(validarNombre('Ana#', 'apellido'), M.soloLetras);
  assert.equal(validarNombre('Luis$', 'nombre'), M.soloLetras);
});
test('nombre de una letra', () => assert.equal(validarNombre('J', 'nombre'), M.largoNombre));
test('nombre de 50 caracteres pasa y 51 falla', () => {
  const nombre50 = 'Ana Maria de los Angeles del Carmen Guadalupe Rosa';
  assert.equal(nombre50.length, 50);
  assert.equal(validarNombre(nombre50, 'nombre'), null);
  assert.equal(validarNombre(nombre50 + 'a', 'nombre'), M.largoNombre);
});
test('apellido de 80 caracteres pasa y 81 falla', () => {
  const apellido80 = 'De la Rosa Montenegro Villanueva Fernandez Gutierrez Dominguez Castellanos Solar';
  assert.equal(apellido80.length, 80);
  assert.equal(validarNombre(apellido80, 'apellido'), null);
  assert.equal(validarNombre(apellido80 + 'a', 'apellido'), M.largoApellido);
});
test('nombre con teclas al azar no pasa', () => {
  assert.equal(validarNombre('jasndajshasjdhashjahdjsaadad', 'nombre'), M.nombreInvalido);
});
test('apellido con teclas al azar no pasa', () => {
  assert.equal(validarNombre('qwertasdfgzxcvbnm', 'apellido'), M.apellidoInvalido);
});

// ---------- teléfono ----------
test('teléfono local válido de exactamente 10 dígitos', () => assert.equal(validarTelefono('3871234567'), null));
test('teléfono internacional con + válido (11 a 13 caracteres)', () => {
  assert.equal(validarTelefono('+5493871234'), null);
  assert.equal(validarTelefono('+549387123456'), null);
});
test('teléfono vacío', () => assert.equal(validarTelefono('  '), M.telefonoVacio));
test('teléfono con letras o símbolos falla', () => {
  assert.equal(validarTelefono('387-123456'), M.telefonoFormato);
  assert.equal(validarTelefono('38712a4567'), M.telefonoFormato);
  assert.equal(validarTelefono('+'), M.telefonoFormato);
  assert.equal(validarTelefono('54+12345678'), M.telefonoFormato);
});
test('teléfono local con menos o más de 10 dígitos falla', () => {
  assert.equal(validarTelefono('387123456'), M.telefonoLargoLocal);
  assert.equal(validarTelefono('38712345678'), M.telefonoLargoLocal);
});
test('teléfono internacional con + fuera de rango (11-13) falla', () => {
  assert.equal(validarTelefono('+549387123'), M.telefonoLargoInternacional);
  assert.equal(validarTelefono('+5493871234567'), M.telefonoLargoInternacional);
});

// ---------- clave ----------
test('clave fuerte', () => assert.equal(validarClave('Clave123!'), null));
test('clave vacía', () => assert.equal(validarClave(''), M.claveVacia));
test('clave débil', () => assert.equal(validarClave('clave123'), M.claveDebil));
test('requisitos de una clave débil', () => assert.deepEqual(requisitosClave('clave123'),
  { largo: true, mayuscula: false, minuscula: true, numero: true, simbolo: false }));
test('requisitos de una clave vacía', () => assert.deepEqual(requisitosClave(''),
  { largo: false, mayuscula: false, minuscula: false, numero: false, simbolo: false }));
test('confirmación distinta', () => assert.equal(validarConfirmacion('Clave123!', 'Clave123'), M.claveNoCoincide));
test('confirmación vacía', () => assert.equal(validarConfirmacion('Clave123!', ''), M.confirmarVacio));
test('confirmación igual', () => assert.equal(validarConfirmacion('Clave123!', 'Clave123!'), null));
test('en el login no se valida el formato ni se recorta la clave', () => assert.equal(validarClaveLogin(' x '), null));
test('en el login la clave vacía da error', () => assert.equal(validarClaveLogin(''), M.claveVacia));

// ---------- formularios completos ----------
test('registro válido no tiene errores', () => assert.deepEqual(validarRegistro({
  nombre: 'Mario', apellido: 'Flores', correo: 'mario@gmail.com', telefono: '3871234567', clave: 'Clave123!', confirmar: 'Clave123!',
}), {}));
test('registro vacío marca todos los campos', () => assert.deepEqual(
  Object.keys(validarRegistro({ nombre: '', apellido: '', correo: '', telefono: '', clave: '', confirmar: '' })).sort(),
  ['apellido', 'clave', 'confirmar', 'correo', 'nombre', 'telefono']));
test('login válido', () => assert.deepEqual(validarLogin({ correo: 'a@b.com', clave: 'x' }), {}));
test('login vacío', () => assert.deepEqual(validarLogin({ correo: '', clave: '' }), { correo: M.correoVacio, clave: M.claveVacia }));

// ---------- patente ----------
test('patente se normaliza: mayúsculas, sin espacios ni guiones', () => assert.equal(normalizarPatente(' ab-123 cd '), 'AB123CD'));
test('patente vieja y Mercosur son válidas', () => {
  assert.equal(validarPatente('abc123'), null);
  assert.equal(validarPatente('AB123CD'), null);
  assert.equal(validarPatente('AB 123 CD'), null);
});
test('patente corta', () => assert.equal(validarPatente('AB12'), M.patenteFormato));
test('patente vacía', () => assert.equal(validarPatente(''), M.patenteVacia));

// ---------- números ----------
test('kg con punto de miles', () => assert.equal(leerNumero('1.500', { decimales: false }), 1500));
test('kg sin puntos', () => assert.equal(leerNumero('40000', { decimales: false }), 40000));
test('m3 con coma decimal', () => assert.equal(leerNumero('12,5', { decimales: true }), 12.5));
test('m3 con punto decimal', () => assert.equal(leerNumero('12.5', { decimales: true }), 12.5));
test('número con letras es inválido', () => assert.equal(leerNumero('12a', { decimales: true }), null));
test('número vacío es null', () => assert.equal(leerNumero('', { decimales: false }), null));
test('negativo es inválido', () => assert.equal(leerNumero('-1', { decimales: false }), null));

// ---------- vehículo completo ----------
const valido = {
  patente: 'AB123CD', marcaModelo: 'Ford Transit', tipo: 'Furgón Urbano',
  capacidadKg: '1500', capacidadM3: '12', estado: 'Disponible',
};
test('listas cerradas de tipos y estados', () => {
  assert.deepEqual(TIPOS_VEHICULO, ['Utilitario Mediano', 'Furgón Urbano', 'Camión Liviano', 'Camión Pesado']);
  assert.deepEqual(ESTADOS_VEHICULO, ['Disponible', 'En Viaje', 'En Mantenimiento', 'Fuera de Servicio']);
});
test('vehículo válido', () => assert.deepEqual(validarVehiculo(valido, { anioActual: 2026 }), {}));
test('vehículo con todos los errores', () => {
  const e = validarVehiculo({
    patente: 'X', marcaModelo: '', tipo: 'Moto', capacidadKg: '50', capacidadM3: '0',
    estado: 'Disponible', anio: '1970', kilometraje: '-1', observaciones: 'x'.repeat(301),
  }, { anioActual: 2026 });
  assert.deepEqual(Object.keys(e).sort(),
    ['anio', 'capacidadKg', 'capacidadM3', 'kilometraje', 'marcaModelo', 'observaciones', 'patente', 'tipo']);
  assert.equal(e.capacidadKg, M.kgRango);
  assert.equal(e.capacidadM3, M.m3Rango);
  assert.equal(e.anio, M.anioRango(2027));
  assert.equal(e.tipo, M.tipoVacio);
  assert.equal(e.observaciones, M.obsLargo);
});
test('el año que viene está permitido', () => assert.equal(validarVehiculo({ ...valido, anio: '2027' }, { anioActual: 2026 }).anio, undefined));
test('dos años adelante no', () => assert.equal(validarVehiculo({ ...valido, anio: '2028' }, { anioActual: 2026 }).anio, M.anioRango(2027)));
test('kg con formato argentino es válido', () => assert.equal(validarVehiculo({ ...valido, capacidadKg: '1.500' }, { anioActual: 2026 }).capacidadKg, undefined));
test('m3 con letras da "solo números"', () => assert.equal(validarVehiculo({ ...valido, capacidadM3: '12a' }, { anioActual: 2026 }).capacidadM3, M.numeroInvalido));
test('kg vacío da error de rango', () => assert.equal(validarVehiculo({ ...valido, capacidadKg: '' }, { anioActual: 2026 }).capacidadKg, M.kgVacio));
test('opcionales vacíos no dan error', () => assert.deepEqual(validarVehiculo({ ...valido, anio: '', kilometraje: '', observaciones: '' }, { anioActual: 2026 }), {}));
test('estado vacío', () => assert.equal(validarVehiculo({ ...valido, estado: '' }, { anioActual: 2026 }).estado, M.estadoVacio));
test('marca de una letra', () => assert.equal(validarVehiculo({ ...valido, marcaModelo: 'F' }, { anioActual: 2026 }).marcaModelo, M.marcaLargo));
test('marca y modelo acepta números y separadores habituales', () => {
  const ejemplos = [
    'Ford F-150', 'Mercedes-Benz Sprinter 314', 'Toyota Hilux 2.8',
    'VW Caddy 2.0 TDI (4x2)', 'Citroën Jumpy 1.6 / 2.0',
  ];
  for (const marcaModelo of ejemplos) {
    assert.equal(validarVehiculo({ ...valido, marcaModelo }, { anioActual: 2026 }).marcaModelo, undefined);
  }
});
test('marca y modelo rechaza símbolos', () => {
  for (const marcaModelo of ['Ford@150', 'Ford #150', 'Transit$', 'Ford😀', 'Camión_150']) {
    assert.equal(validarVehiculo({ ...valido, marcaModelo }, { anioActual: 2026 }).marcaModelo, M.marcaSimbolos);
  }
});

// Arreglos de detalles menores: el punto solo es de miles si separa grupos de 3 cifras
test('kg "1.50" no se lee como 150', () => assert.equal(leerNumero('1.50', { decimales: false }), null));
test('kg con punto de miles mal puesto es inválido', () => assert.equal(leerNumero('1.5000', { decimales: false }), null));
test('kg con dos puntos de miles', () => assert.equal(leerNumero('1.500.000', { decimales: false }), 1500000));
test('m3 "1.500" se lee como mil quinientos (y el rango lo marca)', () => assert.equal(leerNumero('1.500', { decimales: true }), 1500));
test('m3 con miles y coma decimal', () => assert.equal(leerNumero('1.500,5', { decimales: true }), 1500.5));
test('m3 "1.5" sigue siendo decimal', () => assert.equal(leerNumero('1.5', { decimales: true }), 1.5));

test('sin sugerencia para mail.com (existe)', () => assert.equal(sugerirCorreo('ana@mail.com'), null));
test('sin sugerencia para ymail.com (existe)', () => assert.equal(sugerirCorreo('ana@ymail.com'), null));
test('sugiere .com en cualquier dominio cuando escriben .con', () => assert.equal(sugerirCorreo('rrhh@empresa.con'), 'rrhh@empresa.com'));
test('sugiere .com.ar cuando escriben .con.ar', () => assert.equal(sugerirCorreo('rrhh@empresa.con.ar'), 'rrhh@empresa.com.ar'));
