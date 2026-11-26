import React from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import colors, { contraste } from '../theme/colors';

// Acceso directo al Inicio desde las pantallas que se apilan arriba del panel.
// Usa popTo (no navigate) para no dejar pantallas intermedias en la pila.
export default function BotonInicioHeader({ navigation }) {
  const esIOS = Platform.OS === 'ios';
  const Icono = esIOS ? Ionicons : FontAwesome;
  const nombre = esIOS ? 'home-outline' : 'home';

  return (
    <Pressable
      onPress={() => navigation.popTo('Inicio')}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Volver al inicio"
      accessibilityHint="Cierra esta pantalla y muestra el inicio"
      style={({ pressed }) => [styles.boton, pressed && styles.presionado]}
    >
      <Icono name={nombre} size={esIOS ? 24 : 19} color={contraste.sobrePrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    marginRight: 4,
    backgroundColor: colors.primary,
  },
  presionado: { backgroundColor: colors.primaryDark },
});
