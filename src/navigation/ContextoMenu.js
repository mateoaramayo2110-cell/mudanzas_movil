import { createContext, useContext } from 'react';

// El menú inferior vive fuera de las pantallas, así que necesitamos un canal chico
// para avisarles qué pestaña está activa y para pedir un cambio de pestaña.
// El stack real (FormularioVehiculo) sigue usando el navigation de React Navigation.
export const ContextoMenu = createContext({
  pestana: 'Inicio',
  irA: () => {},
  registrarBloqueo: { current: () => {} },
});

export function useMenu() {
  return useContext(ContextoMenu);
}
