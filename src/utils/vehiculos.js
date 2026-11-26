// Funciones de ayuda para mostrar la lista de vehículos.
// JavaScript puro (sin react-native) así lo probamos con npm test.
import { normalizarPatente, leerNumero } from '../validation/reglas.js';

// Normaliza texto para comparar en búsquedas: sin tildes, minúsculas y sin espacios/puntos/guiones
function normalizarBusqueda(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s.\-]/g, '');
}

// Busca por patente o por marca/modelo, y filtra por estado.
// filtro 'activos' = todos menos los que están Fuera de Servicio (los dados de baja)
export function filtrarVehiculos(lista, { texto = '', filtro = 'activos' }) {
  const buscado = normalizarBusqueda(texto);
  return lista.filter((v) => {
    const pasaFiltro = filtro === 'activos' ? v.estado !== 'Fuera de Servicio' : v.estado === filtro;
    if (!pasaFiltro) return false;
    if (!buscado) return true;
    const patente = normalizarBusqueda(v.patente);
    const modelo = normalizarBusqueda(v.marcaModelo);
    return patente.includes(buscado) || modelo.includes(buscado);
  });
}

// 1500 → "1.500" y 12.5 → "12,5" (formato argentino, hecho a mano para no depender del celular)
export function numeroAR(n) {
  const [entero, decimal] = String(n).split('.');
  const conPuntos = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimal ? `${conPuntos},${decimal}` : conPuntos;
}

// "1.500 kg · 12 m³"
export function formatearCapacidad(kg, m3) {
  return `${numeroAR(kg)} kg · ${numeroAR(m3)} m³`;
}

// "85.000 km"
export function formatearKilometraje(km) {
  return `${numeroAR(km)} km`;
}

// Firestore deja guardar hasta ~1 MB por documento: si la foto ya comprimida pasa los 900.000
// caracteres, la rechazamos para que no falle al guardar
export function fotoDemasiadoGrande(dataUri) {
  return (dataUri || '').length > 900000;
}

// ¿Los dos formularios tienen lo mismo? Compara campo por campo (rápido aunque la foto sea larga,
// en vez de pasar todo a texto en cada dibujo de la pantalla)
export function mismosDatos(a, b) {
  const campos = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const campo of campos) if (a[campo] !== b[campo]) return false;
  return true;
}

// Del formulario (todo texto) a lo que guardamos en Firestore (números de verdad).
// Los opcionales vacíos no se mandan (así no quedan campos vacíos en la base).
export function armarVehiculo(valores) {
  const v = {
    patente: normalizarPatente(valores.patente),
    marcaModelo: String(valores.marcaModelo).trim(),
    tipo: valores.tipo,
    estado: valores.estado,
    capacidadKg: leerNumero(valores.capacidadKg, { decimales: false }),
    capacidadM3: leerNumero(valores.capacidadM3, { decimales: true }),
  };
  const anio = leerNumero(valores.anio, { decimales: false });
  const km = leerNumero(valores.kilometraje, { decimales: false });
  const obs = String(valores.observaciones ?? '').trim();
  if (anio !== null) v.anio = anio;
  if (km !== null) v.kilometraje = km;
  if (obs) v.observaciones = obs;
  if (valores.foto) v.foto = valores.foto;
  return v;
}

// Al revés: de lo guardado en Firestore al formulario (los números pasan a texto, con coma decimal)
export function vehiculoAFormulario(v) {
  const aTexto = (n) => (n === undefined || n === null ? '' : String(n).replace('.', ','));
  return {
    patente: v.patente,
    marcaModelo: v.marcaModelo ?? '',
    tipo: v.tipo ?? '',
    estado: v.estado ?? 'Disponible',
    capacidadKg: aTexto(v.capacidadKg),
    capacidadM3: aTexto(v.capacidadM3),
    anio: aTexto(v.anio),
    kilometraje: aTexto(v.kilometraje),
    observaciones: v.observaciones ?? '',
    foto: v.foto ?? null,
  };
}
