import React, { memo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import colors from '../theme/colors';

// Pantalla de arranque: muestra el logo original en cuanto se dibuja el JS,
// sin esperar a que carguen las fuentes Poppins ni a que Firebase confirme la sesión.
function PantallaCargaBase({ etiqueta = 'Cargando…' }) {
  return (
    <View
      style={styles.raiz}
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      accessibilityLabel={etiqueta}
    >
      <Image
        source={require('../../assets/logo-carga.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="Logo de Mudanzas Salta"
      />
      <Text style={styles.etiqueta}>{etiqueta}</Text>
    </View>
  );
}

export default memo(PantallaCargaBase);

const styles = StyleSheet.create({
  raiz: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    padding: 32,
    backgroundColor: colors.background,
  },
  logo: { width: 190, height: 108 },
  // Fuente del sistema a propósito: Poppins todavía no está cargada en este punto.
  etiqueta: {
    fontSize: 14,
    color: colors.textMuted,
  },
});
