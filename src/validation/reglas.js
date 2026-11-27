// Reglas de validación de la app. Cada validarX devuelve null si está bien,
// o el texto del error para mostrar debajo del campo.
// Es JavaScript puro (nada de react-native ni firebase) así lo probamos con npm test.
import { M } from './mensajes.js';

// Listas cerradas, iguales a las del sistema web (vehiculos/forms.py)
export const TIPOS_VEHICULO = ['Utilitario Mediano', 'Furgón Urbano', 'Camión Liviano', 'Camión Pesado'];
export const ESTADOS_VEHICULO = ['Disponible', 'En Viaje', 'En Mantenimiento', 'Fuera de Servicio'];

const texto = (v) => (v == null ? '' : String(v));

// ---------- correo ----------

// La regex del PDF del profe: usuario + @ + dominio + extensión de 2 letras o más
const REGEX_CORREO = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export function validarCorreo(valor) {
  const original = texto(valor);
  if (!original.trim()) return M.correoVacio;
  if (/\s/.test(original)) return M.correoEspacios;
  const correo = original.toLowerCase();
  if (!REGEX_CORREO.test(correo)) return M.correoFormato;
  return null;
}

// Dominios conocidos para sugerir cuando alguien se equivoca al escribir
const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.ar', 'live.com', 'icloud.com'];

// Cuántas letras hay que cambiar para pasar de una palabra a otra (distancia de Levenshtein)
function distancia(a, b) {
  const fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = guardado;
    }
  }
  return fila[b.length];
}

// Dominios que existen y se parecen a los de arriba (ej. mail.com vs gmail.com): a estos no les sugerimos nada
const OTROS_VALIDOS = [
  'mail.com', 'ymail.com', 'gmx.com', 'aol.com', 'msn.com', 'me.com', 'proton.me', 'protonmail.com',
  'hotmail.com.ar', 'live.com.ar', 'outlook.es', 'outlook.com.ar',
];

// Si el dominio se parece mucho a uno conocido (ej. gmial.com), devolvemos el correo corregido.
// También arreglamos ".con" → ".com" en cualquier dominio (ej. empresa.con).
// Si está bien escrito o no se parece a ninguno, devolvemos null (no molestamos).
export function sugerirCorreo(valor) {
  const correo = texto(valor).trim();
  const arroba = correo.lastIndexOf('@');
  if (arroba < 1) return null;
  const usuario = correo.slice(0, arroba);
  const escrito = correo.slice(arroba + 1).toLowerCase();
  if (!escrito) return null;
  const dominio = escrito.replace(/\.(con|cmo|ocm|comm|vom|xom)(\.ar)?$/, '.com$2');
  const corregido = dominio !== escrito ? `${usuario}@${dominio}` : null;
  if (DOMINIOS.includes(dominio) || OTROS_VALIDOS.includes(dominio)) return corregido;
  let mejor = null;
  let menor = 3; // solo sugerimos si hay 1 o 2 letras de diferencia
  for (const conocido of DOMINIOS) {
    const d = distancia(dominio, conocido);
    if (d < menor) { menor = d; mejor = conocido; }
  }
  return mejor ? `${usuario}@${mejor}` : corregido;
}

// ---------- nombre y apellido ----------

// Solo letras (con tildes, diéresis y ñ), espacios, apóstrofos y guiones.
const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/;
const VOCALES = /[AEIOUÁÉÍÓÚÜaeiouáéíóúü]/;

function tieneFormaNombreReal(valor) {
  const partes = valor.split(/[\s'-]+/).filter(Boolean);
  if (partes.length === 0) return false;

  return partes.every((parte) => {
    if (parte.length < 2) return false;
    if (/(.)\1{3,}/u.test(parte)) return false;
    if (!VOCALES.test(parte)) return false;
    // Evita teclazos/gibberish: en nombres reales no suele haber 4 consonantes seguidas
    // ni tramos largos sin vocales.
    if (/[BCDFGHJKLMNÑPQRSTVWXYZbcdfghjklmnñpqrstvwxyz]{4,}/u.test(parte)) return false;
    if (!/(.{0,3}[AEIOUÁÉÍÓÚÜaeiouáéíóúü])/u.test(parte)) return false;
    for (let i = 0; i <= parte.length - 4; i += 1) {
      if (!VOCALES.test(parte.slice(i, i + 4))) return false;
    }
    return true;
  });
}

export function validarNombre(valor, campo = 'nombre') {
  const nombre = texto(valor).trim().replace(/\s+/g, ' ');
  const esApellido = campo === 'apellido';
  const max = esApellido ? 80 : 50;
  if (!nombre) return esApellido ? M.apellidoVacio : M.nombreVacio;
  if (!REGEX_NOMBRE.test(nombre)) return M.soloLetras;
  if (nombre.length < 2 || nombre.length > max) {
    return esApellido ? M.largoApellido : M.largoNombre;
  }
  if (!tieneFormaNombreReal(nombre)) {
    return esApellido ? M.apellidoInvalido : M.nombreInvalido;
  }
  return null;
}

// ---------- teléfono ----------

export function validarTelefono(valor) {
  const telefono = texto(valor).trim();
  if (!telefono) return M.telefonoVacio;
  if (telefono.startsWith('+')) {
    if (!/^\+\d+$/.test(telefono)) return M.telefonoFormato;
    if (telefono.length < 11 || telefono.length > 13) return M.telefonoLargoInternacional;
    return null;
  }
  if (!/^\d+$/.test(telefono)) return M.telefonoFormato;
  if (telefono.length !== 10) return M.telefonoLargoLocal;
  return null;
}

// ---------- contraseña ----------

// Los 5 requisitos de la clave (los mismos que el sistema web). Sirven para la lista que se tilda en verde.
export function requisitosClave(valor) {
  const clave = texto(valor);
  return {
    largo: clave.length >= 8,
    mayuscula: /[A-Z]/.test(clave),
    minuscula: /[a-z]/.test(clave),
    numero: /\d/.test(clave),
    simbolo: /[^A-Za-z0-9]/.test(clave),
  };
}

export function validarClave(valor) {
  if (!texto(valor)) return M.claveVacia;
  return Object.values(requisitosClave(valor)).every(Boolean) ? null : M.claveDebil;
}

export function validarConfirmacion(clave, confirmar) {
  if (!texto(confirmar)) return M.confirmarVacio;
  return texto(clave) === texto(confirmar) ? null : M.claveNoCoincide;
}

// En el login solo pedimos que haya algo escrito: la clave ya existe y no la tocamos (ni trim)
export function validarClaveLogin(valor) {
  return texto(valor) ? null : M.claveVacia;
}

// ---------- formularios completos ----------

// Junta los errores: si un campo está bien, no aparece en el objeto
const soloErrores = (errores) => Object.fromEntries(Object.entries(errores).filter(([, e]) => e));

export function validarRegistro(d) {
  return soloErrores({
    nombre: validarNombre(d.nombre, 'nombre'),
    apellido: validarNombre(d.apellido, 'apellido'),
    correo: validarCorreo(d.correo),
    telefono: validarTelefono(d.telefono),
    clave: validarClave(d.clave),
    confirmar: validarConfirmacion(d.clave, d.confirmar),
  });
}

export function validarPerfil(d) {
  return soloErrores({
    nombre: validarNombre(d.nombre, 'nombre'),
    apellido: validarNombre(d.apellido, 'apellido'),
    telefono: validarTelefono(d.telefono),
    ciudad: texto(d.ciudad).trim().length > 60 ? M.textoCorto : null,
    puesto: texto(d.puesto).trim().length > 60 ? M.textoCorto : null,
  });
}

export function validarLogin(d) {
  return soloErrores({ correo: validarCorreo(d.correo), clave: validarClaveLogin(d.clave) });
}

// ---------- vehículos ----------

// "ab-123 cd" → "AB123CD": mayúsculas y sin espacios, guiones ni puntos
export function normalizarPatente(valor) {
  return texto(valor).toUpperCase().replace(/[\s.\-]/g, '');
}

export function validarPatente(valor) {
  const patente = normalizarPatente(valor);
  if (!patente) return M.patenteVacia;
  // vieja (ABC123) o Mercosur (AB123CD)
  if (!/^[A-Z]{3}\d{3}$/.test(patente) && !/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(patente)) return M.patenteFormato;
  return null;
}

// Marca/modelo: letras (con tildes y ñ), números y los separadores que aparecen
// en modelos reales (Ford F-150, Hilux 2.8, Caddy 2.0 TDI (4x2)). Rechaza @, #, $ y emojis.
const REGEX_MARCA_MODELO = /^[\p{L}\p{N}\s.\/()\-]+$/u;

function validarMarcaModelo(valor) {
  const marca = texto(valor).trim();
  if (!marca) return M.marcaVacia;
  if (!REGEX_MARCA_MODELO.test(marca)) return M.marcaSimbolos;
  return marca.length < 2 || marca.length > 100 ? M.marcaLargo : null;
}

// Lee un número escrito como se escribe acá: "1.500" (miles con punto) o "12,5" (decimal con coma).
// El punto cuenta como de miles solo si separa grupos de 3 cifras ("1.500", "1.500.000");
// si no, es un decimal ("12.5"). Así "1.50" no se lee como 150.
// Devuelve null si está vacío o no es un número.
const CON_MILES = /^\d{1,3}(\.\d{3})+(,\d+)?$/;

export function leerNumero(valor, { decimales }) {
  let s = texto(valor).trim();
  if (!s) return null;
  if (CON_MILES.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!decimales) return /^\d+$/.test(s) ? Number(s) : null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

// Valida un número con su rango. Si es opcional y está vacío, está bien.
function validarNumero(valor, { min, max, decimales, obligatorio, vacio, rango }) {
  if (!texto(valor).trim()) return obligatorio ? vacio : null;
  const n = leerNumero(valor, { decimales });
  if (n === null) return M.numeroInvalido;
  return n < min || n > max ? rango : null;
}

export function validarVehiculo(d, { anioActual }) {
  const anioMax = anioActual + 1; // se acepta el modelo del año que viene
  return soloErrores({
    patente: validarPatente(d.patente),
    marcaModelo: validarMarcaModelo(d.marcaModelo),
    tipo: TIPOS_VEHICULO.includes(d.tipo) ? null : M.tipoVacio,
    estado: ESTADOS_VEHICULO.includes(d.estado) ? null : M.estadoVacio,
    capacidadKg: validarNumero(d.capacidadKg, { min: 100, max: 40000, decimales: false, obligatorio: true, vacio: M.kgVacio, rango: M.kgRango }),
    capacidadM3: validarNumero(d.capacidadM3, { min: 1, max: 100, decimales: true, obligatorio: true, vacio: M.m3Vacio, rango: M.m3Rango }),
    anio: validarNumero(d.anio, { min: 1980, max: anioMax, decimales: false, obligatorio: false, rango: M.anioRango(anioMax) }),
    kilometraje: validarNumero(d.kilometraje, { min: 0, max: 2000000, decimales: false, obligatorio: false, rango: M.kmRango }),
    observaciones: texto(d.observaciones).trim().length > 300 ? M.obsLargo : null,
  });
}
