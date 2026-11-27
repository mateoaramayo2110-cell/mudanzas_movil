import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Campo de selección reutilizable: abre un modal para elegir una opción (tipo, estado, etc.)
export default function CampoElegir({ etiqueta, icono, valor, placeholder, error, estado = 'neutro', onPress, requerido = false }) {
  const colorBorde = estado === 'error' ? colors.danger : estado === 'ok' ? contraste.acentoPositivo : colors.border;

  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>
        {etiqueta}
        {requerido ? <Text style={styles.requerido}> *</Text> : null}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.elegir, { borderColor: colorBorde }, pressed && styles.presionado]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}${requerido ? ', obligatorio' : ''}: ${valor || 'sin elegir'}`}
        accessibilityHint="Tocá para elegir una opción"
        accessibilityState={{ required: requerido || undefined }}
      >
        <FontAwesome name={icono} size={18} color={contraste.acentoClaro} style={styles.icono} />
        <Text style={[styles.elegirTexto, !valor && styles.placeholder]}>{valor || placeholder}</Text>
        <FontAwesome name="chevron-down" size={14} color={colors.textMuted} />
      </Pressable>
      {estado === 'error' && error ? (
        <View style={styles.filaError} accessibilityLiveRegion="polite">
          <FontAwesome name="exclamation-circle" size={14} color={colors.danger} />
          <Text style={styles.textoError}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { width: '100%', marginBottom: 12 },
  etiqueta: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textDark, marginBottom: 6 },
  requerido: { color: colors.danger, fontFamily: fonts.bold },
  elegir: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surfaceMuted,
  },
  presionado: { opacity: 0.85 },
  icono: { marginRight: 10, width: 20, textAlign: 'center' },
  elegirTexto: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textDark },
  placeholder: { color: colors.placeholder },
  filaError: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 4 },
  textoError: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
});
