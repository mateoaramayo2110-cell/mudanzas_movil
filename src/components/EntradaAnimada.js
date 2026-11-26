import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import useMovimientoReducido from '../hooks/useMovimientoReducido';

// Entrada suave y única: opacidad + subida de 12 px, propiedades que anima la GPU.
// Usa solo el Animated que ya trae React Native (sin librerías nuevas) y respeta
// la preferencia de "reducir movimiento" del dispositivo.
export default function EntradaAnimada({ children, delay = 0, style }) {
  const opacidad = useRef(new Animated.Value(0)).current;
  const subida = useRef(new Animated.Value(12)).current;
  const reducirMovimiento = useMovimientoReducido();

  useEffect(() => {
    if (reducirMovimiento) {
      opacidad.setValue(1);
      subida.setValue(0);
      return undefined;
    }
    opacidad.setValue(0);
    subida.setValue(12);
    const animacion = Animated.parallel([
      Animated.timing(opacidad, {
        toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.timing(subida, {
        toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
    ]);
    animacion.start();
    return () => animacion.stop();
  }, [opacidad, subida, delay, reducirMovimiento]);

  return (
    <Animated.View style={[style, { opacity: opacidad, transform: [{ translateY: subida }] }]}>
      {children}
    </Animated.View>
  );
}
