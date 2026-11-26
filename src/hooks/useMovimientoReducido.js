import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Una sola fuente de verdad para saber si el dispositivo pide menos movimiento.
// Las animaciones de la app leen este hook y, si está activo, muestran el estado final
// directamente: nadie tiene que esperar a que termine un pulso o una entrada.
export default function useMovimientoReducido() {
  const [reducirMovimiento, setReducirMovimiento] = useState(false);

  useEffect(() => {
    let activo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (activo) setReducirMovimiento(!!valor);
    });
    const suscripcion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducirMovimiento);
    return () => {
      activo = false;
      suscripcion?.remove?.();
    };
  }, []);

  return reducirMovimiento;
}
