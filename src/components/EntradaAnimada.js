import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import useMovimientoReducido from '../hooks/useMovimientoReducido';

// Entrada suave y única: opacidad + subida + escala leve, animadas por GPU.
// Usa solo Animated de React Native y respeta "reducir movimiento".
export default function EntradaAnimada({ children, delay = 0, style, distancia = 14 }) {
  const opacidad = useRef(new Animated.Value(0)).current;
  const subida = useRef(new Animated.Value(distancia)).current;
  const escala = useRef(new Animated.Value(0.985)).current;
  const reducirMovimiento = useMovimientoReducido();

  useEffect(() => {
    if (reducirMovimiento) {
      opacidad.setValue(1);
      subida.setValue(0);
      escala.setValue(1);
      return undefined;
    }
    opacidad.setValue(0);
    subida.setValue(distancia);
    escala.setValue(0.985);
    const animacion = Animated.parallel([
      Animated.timing(opacidad, {
        toValue: 1, duration: 460, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.timing(subida, {
        toValue: 0, duration: 460, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.timing(escala, {
        toValue: 1, duration: 460, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
    ]);
    animacion.start();
    return () => animacion.stop();
  }, [opacidad, subida, escala, delay, distancia, reducirMovimiento]);

  return (
    <Animated.View style={[style, { opacity: opacidad, transform: [{ translateY: subida }, { scale: escala }] }]}>
      {children}
    </Animated.View>
  );
}
