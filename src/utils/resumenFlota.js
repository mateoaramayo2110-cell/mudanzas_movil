// Resumen que aparece en el inicio: cuenta los estados y elige los vehículos que conviene mostrar.
// JavaScript puro (sin react-native ni firebase) para poder probarlo con npm test.
import { filtrarVehiculos } from './vehiculos.js';

const PRIORIDAD = {
  'En Viaje': 0,
  'Disponible': 1,
  'En Mantenimiento': 2,
  'Fuera de Servicio': 3,
};

export function resumirFlota(lista = []) {
  const vehiculos = Array.isArray(lista) ? lista : [];
  const activos = filtrarVehiculos(vehiculos, { filtro: 'activos' });
  const cantidad = (estado) => activos.filter((v) => v.estado === estado).length;

  // Los que están en viaje van primero; el resto sigue el orden de prioridad del panel.
  const enRuta = [...activos]
    .sort((a, b) => (PRIORIDAD[a.estado] ?? 4) - (PRIORIDAD[b.estado] ?? 4))
    .slice(0, 3);

  return {
    total: activos.length,
    disponibles: cantidad('Disponible'),
    enViaje: cantidad('En Viaje'),
    mantenimiento: cantidad('En Mantenimiento'),
    fueraServicio: vehiculos.length - activos.length,
    enRuta,
  };
}
