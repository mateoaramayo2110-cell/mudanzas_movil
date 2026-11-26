import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Esqueleto, { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const DATOS = [0, 1, 2, 3, 4];

function CampoSkeleton() {
  return (
    <View style={styles.campo}>
      <Hueso forma="corta" estilo={styles.etiqueta} />
      <Hueso forma="caja" />
    </View>
  );
}

// "Mi Perfil" se dibuja completo antes de cargar los datos del dispositivo:
// avatar, tarjeta de datos personales, cuenta y botón de guardar.
function PerfilSkeletonBase() {
  return (
    <Esqueleto etiqueta="Cargando tu perfil…" estilo={styles.contenedor}>
      <View style={styles.fotoBloque}>
        <Hueso forma="avatar" />
        <Hueso forma="titulo" estilo={styles.fotoTitulo} />
        <Hueso forma="linea" estilo={styles.fotoNota} />
      </View>

      <View style={styles.tarjeta}>
        <Hueso forma="corta" estilo={styles.titulo} />
        {DATOS.map((i) => <CampoSkeleton key={i} />)}
      </View>

      <View style={styles.tarjeta}>
        <Hueso forma="corta" estilo={styles.titulo} />
        <CampoSkeleton />
        <Hueso forma="media" estilo={styles.verificado} />
      </View>

      <Hueso forma="boton" estilo={styles.boton} />
    </Esqueleto>
  );
}

export default memo(PerfilSkeletonBase);

const styles = StyleSheet.create({
  contenedor: { flex: 1, padding: 20, paddingBottom: 40 },
  fotoBloque: { alignItems: 'center', marginBottom: 20 },
  fotoTitulo: { marginTop: 12 },
  fotoNota: { width: '46%', marginTop: 8 },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 18, borderWidth: 1, borderColor: colors.borderLight,
    padding: 18, marginBottom: 14,
  },
  titulo: { height: 14, marginBottom: 14 },
  campo: { gap: 8, marginBottom: 14 },
  etiqueta: { height: 12 },
  verificado: { height: 12 },
  boton: { marginTop: 4 },
});
