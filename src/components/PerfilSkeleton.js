import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Esqueleto, { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const DATOS = [0, 1, 2, 3, 4];

function FilaSkeleton() {
  return (
    <View style={styles.fila}>
      <Hueso estilo={styles.icono} />
      <View style={styles.filaTexto}>
        <Hueso forma="corta" estilo={styles.etiqueta} />
        <Hueso forma="linea" estilo={styles.valor} />
      </View>
    </View>
  );
}

// "Mi Perfil" se dibuja completo antes de cargar los datos del dispositivo:
// avatar, tarjetas de información y botón de editar.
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
        {DATOS.map((i) => <FilaSkeleton key={i} />)}
      </View>

      <View style={styles.tarjeta}>
        <Hueso forma="corta" estilo={styles.titulo} />
        <FilaSkeleton />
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
  fila: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  icono: { width: 36, height: 36, borderRadius: 12 },
  filaTexto: { flex: 1, gap: 6 },
  etiqueta: { height: 10, width: '35%' },
  valor: { height: 14, width: '70%' },
  verificado: { height: 12, marginTop: 10 },
  boton: { marginTop: 4 },
});
