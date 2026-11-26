import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import colors from '../theme/colors';
import useMovimientoReducido from '../hooks/useMovimientoReducido';

// Un solo pulso para todos los huesos de un skeleton: anima opacidad (GPU) con
// useNativeDriver, nunca anchos ni márgenes. Comparte un único Animated.Value
// entre los hijos para no tener una animación por cada hueso.
// Respeta la preferencia "reducir movimiento" del dispositivo: sin movimiento,
// los huesos quedan quietos y opacos (sigue siendo un placeholder legible).
const ContextoEsqueleto = createContext(null);

export function Hueso({ forma = 'linea', estilo }) {
  const compartido = useContext(ContextoEsqueleto);
  return (
    <Animated.View
      style={[styles.hueso, styles[forma], estilo, compartido?.estilo]}
      accessible={false}
    />
  );
}

export default function Esqueleto({
  children, etiqueta = 'Cargando…', estilo, activo = true,
}) {
  const opacidad = useRef(new Animated.Value(1)).current;
  const reducirMovimiento = useMovimientoReducido();

  useEffect(() => {
    if (!activo || reducirMovimiento) {
      opacidad.setValue(1);
      return undefined;
    }
    opacidad.setValue(0.55);
    const pulso = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidad, {
          toValue: 1, duration: 780, easing: Easing.inOut(Easing.ease), useNativeDriver: true,
        }),
        Animated.timing(opacidad, {
          toValue: 0.55, duration: 780, easing: Easing.inOut(Easing.ease), useNativeDriver: true,
        }),
      ]),
    );
    pulso.start();
    return () => pulso.stop();
  }, [activo, opacidad, reducirMovimiento]);

  // Referencia estable: todos los huesos comparten el mismo objeto de estilo.
  const valor = useMemo(() => ({ estilo: { opacity: opacidad } }), [opacidad]);

  return (
    <View
      style={[styles.contenedor, estilo]}
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      accessibilityLabel={etiqueta}
    >
      <ContextoEsqueleto.Provider value={valor}>{children}</ContextoEsqueleto.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { backgroundColor: colors.background },
  hueso: { backgroundColor: colors.borderLight, borderRadius: 6 },
  circulo: { width: 44, height: 44, borderRadius: 22 },
  avatar: { width: 104, height: 104, borderRadius: 52 },
  miniatura: { width: 44, height: 44, borderRadius: 10 },
  foto: { width: 68, height: 68, borderRadius: 12 },
  corta: { width: '42%' },
  media: { width: '60%' },
  larga: { width: '82%' },
  titulo: { width: '55%', height: 16 },
  numero: { width: 52, height: 28, borderRadius: 8 },
  linea: { height: 13 },
  chip: { width: 74, height: 24, borderRadius: 12 },
  caja: { height: 48, borderRadius: 12 },
  boton: { height: 52, borderRadius: 14 },
  logo: { width: 118, height: 42, borderRadius: 10 },
  sobreMarca: { backgroundColor: colors.cardBackground },
});
