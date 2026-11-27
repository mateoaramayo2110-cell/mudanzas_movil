import React, { memo } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import colors from '../theme/colors';

// Muestra el logo de la empresa con un contenedor que le da contraste y presencia.
// No modifica el asset: solo mejora cómo se presenta.
function LogoMarcaBase({
  ancho = 150,
  alto = 74,
  variant = 'hero',
  style,
  imagenStyle,
  accessibilityLabel = 'Logo de Mudanzas Salta',
}) {
  const contenedorVariant = variant === 'card' ? styles.contenedorCard : styles.contenedorHero;

  return (
    <View style={[styles.contenedor, contenedorVariant, style]} accessible={false}>
      <Image
        source={require('../../assets/logo.png')}
        style={[{ width: ancho, height: alto }, imagenStyle]}
        resizeMode="contain"
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

export default memo(LogoMarcaBase);

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  contenedorHero: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
    }),
  },
  contenedorCard: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
});
