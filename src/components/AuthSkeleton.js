import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Esqueleto, { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const CAMPOS = [0, 1];

// Placeholder del primer arranque y de la verificación de sesión: replica la
// tarjeta de acceso, para que la pantalla no "salte" cuando aparece el login.
function AuthSkeletonBase({ etiqueta = 'Cargando la aplicación…' }) {
  return (
    <Esqueleto etiqueta={etiqueta} estilo={styles.contenedor}>
      <View style={styles.tarjeta}>
        <View style={styles.logoFondo}>
          <Hueso forma="logo" />
        </View>
        <Hueso forma="titulo" estilo={styles.titulo} />
        <Hueso forma="linea" estilo={styles.subtitulo} />
        {CAMPOS.map((i) => (
          <View key={i} style={styles.campo}>
            <Hueso forma="corta" estilo={styles.etiqueta} />
            <Hueso forma="caja" />
          </View>
        ))}
        <Hueso forma="boton" estilo={styles.boton} />
      </View>
    </Esqueleto>
  );
}

export default memo(AuthSkeletonBase);

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'center', padding: 20 },
  tarjeta: {
    width: '100%', maxWidth: 460, alignSelf: 'center', padding: 24,
    backgroundColor: colors.cardBackground, borderRadius: 20, borderWidth: 1, borderColor: colors.border,
  },
  logoFondo: { alignItems: 'center', marginBottom: 18 },
  titulo: { marginBottom: 8 },
  subtitulo: { marginBottom: 20 },
  campo: { gap: 8, marginBottom: 16 },
  etiqueta: { height: 12 },
  boton: { marginTop: 8 },
});
