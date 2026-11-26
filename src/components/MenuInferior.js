import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, Platform, Pressable, StyleSheet, Text, View,
} from 'react-native';
import { FontAwesome, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';
import useMovimientoReducido from '../hooks/useMovimientoReducido';

// Definición única del menú: la usan la barra y el panel que elige la pantalla.
// En iOS usamos iconos tipo SF Symbols de Ionicons (contorno / relleno); en
// Android se mantiene el dibujo anterior con FontAwesome.
export const PESTANAS = [
  { id: 'Inicio', etiqueta: 'Inicio', icono: 'home', iconoIos: 'home-outline', iconoIosActivo: 'home' },
  {
    id: 'Vehiculos', etiqueta: 'Vehículos', icono: 'truck',
    iconoIos: 'truck-outline', iconoIosActivo: 'truck', libreriaIos: 'material',
  },
  { id: 'Perfil', etiqueta: 'Mi Perfil', icono: 'user', iconoIos: 'person-outline', iconoIosActivo: 'person' },
];

const esIOS = Platform.OS === 'ios';
const GRIS_IOS = '#8E8E93'; // gris del tab bar nativo de iOS

const BotonPestana = memo(function BotonPestana({ pestana, activa, onPress, reducirMovimiento }) {
  const escala = useRef(new Animated.Value(1)).current;
  const opacidad = useRef(new Animated.Value(1)).current;

  const tocar = () => {
    if (!reducirMovimiento) {
      if (esIOS) {
        // El tab bar de iOS no hace "rebote": apenas baja la opacidad al tocar.
        Animated.sequence([
          Animated.timing(opacidad, { toValue: 0.55, duration: 70, useNativeDriver: true }),
          Animated.timing(opacidad, { toValue: 1, duration: 160, useNativeDriver: true }),
        ]).start();
      } else {
        Animated.sequence([
          Animated.timing(escala, { toValue: 0.92, duration: 80, useNativeDriver: true }),
          Animated.timing(escala, {
            toValue: 1, duration: 170, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true,
          }),
        ]).start();
      }
    }
    onPress(pestana.id);
  };

  const animacion = esIOS
    ? { opacity: opacidad }
    : { transform: [{ scale: escala }] };

  const icono = esIOS
    ? (activa ? pestana.iconoIosActivo : pestana.iconoIos)
    : pestana.icono;
  const IconoIos = pestana.libreriaIos === 'material' ? MaterialCommunityIcons : Ionicons;

  return (
    <Animated.View style={[styles.boton, animacion]}>
      <Pressable
        style={({ pressed }) => [
          styles.presionable,
          esIOS ? styles.presionableIos : styles.presionableAndroid,
          pressed && styles.presionado,
        ]}
        onPress={tocar}
        accessibilityRole="tab"
        accessibilityState={{ selected: activa }}
        accessibilityLabel={`Ir a ${pestana.etiqueta}`}
        accessibilityHint={`Muestra la sección ${pestana.etiqueta}`}
      >
        {esIOS ? (
          <IconoIos
            name={icono}
            size={25}
            color={activa ? colors.primary : GRIS_IOS}
          />
        ) : (
          <View style={[styles.cuadroIcono, activa && styles.cuadroIconoActivo]}>
            <FontAwesome
              name={icono}
              size={19}
              color={activa ? contraste.acentoClaro : colors.textLight}
            />
          </View>
        )}
        <Text
          style={[
            styles.etiqueta,
            esIOS && styles.etiquetaIos,
            activa && (esIOS ? styles.etiquetaActivaIos : styles.etiquetaActiva),
          ]}
          numberOfLines={1}
        >
          {pestana.etiqueta}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

// Barra inferior propia: no suma dependencias y anima solo transform/opacity (GPU).
export default function MenuInferior({ pestanaActiva, onCambiar }) {
  const insets = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const posicion = useRef(new Animated.Value(0)).current;
  const reducirMovimiento = useMovimientoReducido();
  const indice = Math.max(0, PESTANAS.findIndex((p) => p.id === pestanaActiva));

  // El indicador es solo de Android; iOS usa el icono relleno + color de acento.
  useEffect(() => {
    if (esIOS || !ancho) return undefined;
    const destino = indice * (ancho / PESTANAS.length) + 12;
    if (reducirMovimiento) {
      posicion.setValue(destino);
      return undefined;
    }
    const animacion = Animated.timing(posicion, {
      toValue: destino,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [ancho, indice, posicion, reducirMovimiento]);

  const anchoIndicador = ancho ? ancho / PESTANAS.length - 24 : 0;

  return (
    <View style={[esIOS ? styles.barraIos : styles.barra, { paddingBottom: insets.bottom }]}>
      <View style={esIOS ? styles.pestanasIos : styles.pestanas} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {!esIOS && ancho ? (
          <Animated.View
            style={[
              styles.indicador,
              { width: anchoIndicador, transform: [{ translateX: posicion }] },
            ]}
          />
        ) : null}
        {PESTANAS.map((pestana) => (
          <BotonPestana
            key={pestana.id}
            pestana={pestana}
            activa={pestana.id === pestanaActiva}
            onPress={onCambiar}
            reducirMovimiento={reducirMovimiento}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 8,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 8 },
    }),
  },
  pestanas: { flexDirection: 'row', paddingHorizontal: 12 },
  boton: { flex: 1 },
  presionable: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  presionableAndroid: { minHeight: 52 },
  presionableIos: { minHeight: 48, justifyContent: 'flex-start', paddingTop: 4 },
  presionado: { opacity: 0.65 },
  cuadroIcono: {
    width: 34, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  cuadroIconoActivo: { backgroundColor: colors.primarySoft },
  etiqueta: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  etiquetaActiva: { fontFamily: fonts.bold, color: contraste.acentoClaro },
  indicador: {
    position: 'absolute', bottom: -8, height: 3, borderRadius: 2,
    backgroundColor: colors.primary,
  },

  // iOS: barra clara y translúcida, borde de 1 px (hairline) y sin indicador.
  barraIos: {
    backgroundColor: 'rgba(249, 249, 249, 0.94)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(60, 60, 67, 0.29)',
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  pestanasIos: { flexDirection: 'row', paddingHorizontal: 6 },
  etiquetaIos: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: GRIS_IOS,
    letterSpacing: -0.1,
  },
  etiquetaActivaIos: { fontFamily: fonts.medium, color: colors.primary },
});
