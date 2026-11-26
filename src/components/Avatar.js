import React, { useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import colors from '../theme/colors';
import fonts from '../theme/fonts';

// Avatar reutilizable: foto de perfil si hay una, o las iniciales sobre fondo naranja suave.
function iniciales(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return partes.map((p) => p[0].toUpperCase()).join('') || 'MS';
}

export default function Avatar({ uri, nombre, tamano = 44, estilo }) {
  const estilos = useMemo(() => StyleSheet.create({
    circulo: { width: tamano, height: tamano, borderRadius: tamano / 2 },
    imagen: { width: tamano, height: tamano, borderRadius: tamano / 2 },
    texto: { fontSize: Math.max(14, Math.round(tamano * 0.36)) },
  }), [tamano]);

  return (
    <View style={[styles.circulo, estilos.circulo, estilo]} accessible={false}>
      {uri ? (
        <Image source={{ uri }} style={estilos.imagen} />
      ) : (
        <Text style={[styles.iniciales, estilos.texto]}>{iniciales(nombre)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iniciales: { fontFamily: fonts.bold, color: colors.primaryDark },
});
