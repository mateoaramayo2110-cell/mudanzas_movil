import React, { createContext, useContext } from 'react';
import {
  Text, Pressable, StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Jerarquía única de botones: una misma forma de pedir una acción en toda la app.
// Componentes compuestos (Boton / BotonTexto / BotonIcono) en vez de children polimórficos:
// el texto siempre es un nodo Text y el ícono siempre es un FontAwesome.
// primario      -> la acción principal de la pantalla (una sola por pantalla)
// secundario    -> otra acción válida, de menor prioridad
// peligro       -> confirmaciones destructivas
// enlace        -> navegación o acciones de texto, sin competir con los botones
// enlacePeligro -> el mismo enlace, pero en rojo (salir, borrar, etc.)

const ContextoBoton = createContext({ variant: 'primario', deshabilitado: false, cargando: false });

const sombra = Platform.select({
  ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.18, shadowRadius: 6 },
  android: { elevation: 3 },
});

// Texto/ícono blanco sobre el naranja de marca y sobre el rojo (preferencia visual).
const COLOR_ICONO = {
  primario: contraste.sobrePrimary,
  secundario: contraste.acentoClaro,
  peligro: contraste.sobreDanger,
  enlace: contraste.acentoClaro,
  enlacePeligro: colors.danger,
};

const esEnlace = (variant) => variant === 'enlace' || variant === 'enlacePeligro';

export function BotonTexto({ children, style, ...props }) {
  const { variant, deshabilitado } = useContext(ContextoBoton);
  return (
    <Text
      style={[styles.texto, styles[`texto_${variant}`], deshabilitado && styles.textoDeshabilitado, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function BotonIcono({ name, derecho = false, size, style, ...props }) {
  const { variant, deshabilitado, cargando } = useContext(ContextoBoton);
  if (cargando) return null;
  const color = deshabilitado ? contraste.deshabilitado : (COLOR_ICONO[variant] || contraste.sobreDanger);
  return (
    <FontAwesome
      name={name}
      size={size || (esEnlace(variant) ? 14 : 17)}
      color={color}
      style={[derecho ? styles.iconoDerecho : styles.icono, style]}
      {...props}
    />
  );
}

export default function Boton({
  children,
  onPress,
  variant = 'primario',
  cargando = false,
  deshabilitado = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  ...props
}) {
  // \"cargando\" bloquea el toque pero conserva el color del botón; \"deshabilitado\" sí lo grisea.
  const inhabilitado = deshabilitado || cargando;
  const colorCarga = deshabilitado ? contraste.deshabilitado : (COLOR_ICONO[variant] || contraste.sobreDanger);

  return (
    <ContextoBoton.Provider value={{ variant, deshabilitado, cargando }}>
      <Pressable
        {...props}
        style={({ pressed }) => [
          styles.base,
          !esEnlace(variant) && styles.lleno,
          styles[variant],
          deshabilitado && styles[`${variant}Deshabilitado`],
          pressed && !inhabilitado && styles.presionado,
          style,
        ]}
        onPress={inhabilitado ? undefined : onPress}
        disabled={inhabilitado}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: inhabilitado, busy: cargando }}
      >
        {cargando ? <ActivityIndicator size="small" color={colorCarga} /> : null}
        {children}
      </Pressable>
    </ContextoBoton.Provider>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    minHeight: 52, borderRadius: 14, paddingHorizontal: 18,
  },
  lleno: { width: '100%' },

  primario: { backgroundColor: colors.primary, ...sombra },
  secundario: { backgroundColor: colors.cardBackground, borderWidth: 1.5, borderColor: colors.border },
  peligro: { backgroundColor: colors.danger, ...sombra },
  enlace: { minHeight: 44, paddingHorizontal: 8, borderRadius: 10 },
  enlacePeligro: { minHeight: 44, paddingHorizontal: 8, borderRadius: 10 },

  primarioDeshabilitado: { backgroundColor: colors.primarySoft, shadowOpacity: 0, elevation: 0 },
  secundarioDeshabilitado: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  peligroDeshabilitado: { backgroundColor: colors.primarySoft, shadowOpacity: 0, elevation: 0 },
  enlaceDeshabilitado: { opacity: 0.6 },
  enlacePeligroDeshabilitado: { opacity: 0.6 },

  texto: { fontFamily: fonts.bold, fontSize: 15 },
  texto_primario: { fontFamily: fonts.bold, fontSize: 15, color: contraste.sobrePrimary },
  texto_secundario: { fontFamily: fonts.semiBold, fontSize: 14, color: contraste.acentoClaro },
  texto_peligro: { fontFamily: fonts.bold, fontSize: 15, color: contraste.sobreDanger },
  texto_enlace: { fontFamily: fonts.semiBold, fontSize: 13, color: contraste.acentoClaro },
  texto_enlacePeligro: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.danger },
  textoDeshabilitado: { color: contraste.deshabilitado },

  icono: { width: 20, textAlign: 'center' },
  iconoDerecho: { width: 18, textAlign: 'center' },
  presionado: { opacity: 0.82 },
});
