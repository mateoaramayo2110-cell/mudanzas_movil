import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Esqueleto, { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const CAMPOS = [0, 1, 2, 3];
const PARES = [0, 1];

function CampoSkeleton({ mitad = false }) {
  return (
    <View style={mitad ? styles.campoMitad : styles.campo}>
      <Hueso forma="corta" estilo={styles.etiqueta} />
      <Hueso forma="caja" />
    </View>
  );
}

// Al editar, el formulario espera a Firestore. Mostramos la misma estructura
// (foto, datos, pares de medidas y guardar) con huesos en lugar de campos.
function FormularioSkeletonBase() {
  return (
    <Esqueleto etiqueta="Cargando el formulario del vehículo…" estilo={styles.contenedor}>
      <View style={styles.wrapper}>
        <Hueso forma="foto" estilo={styles.foto} />

        <View style={styles.tarjeta}>
          {CAMPOS.map((i) => <CampoSkeleton key={i} />)}
          {PARES.map((i) => (
            <View key={i} style={styles.fila}>
              <CampoSkeleton mitad />
              <CampoSkeleton mitad />
            </View>
          ))}
          <CampoSkeleton />
          <Hueso forma="boton" estilo={styles.boton} />
        </View>
      </View>
    </Esqueleto>
  );
}

export default memo(FormularioSkeletonBase);

const styles = StyleSheet.create({
  contenedor: { flex: 1, padding: 16 },
  wrapper: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  foto: { width: '100%', height: undefined, aspectRatio: 4 / 3, borderRadius: 16, marginBottom: 8 },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 20, borderWidth: 1, borderColor: colors.border,
    padding: 18, marginTop: 8,
  },
  campo: { gap: 8, marginBottom: 16 },
  campoMitad: { flex: 1, gap: 8, marginBottom: 16 },
  etiqueta: { height: 12 },
  fila: { flexDirection: 'row', gap: 10 },
  boton: { marginTop: 14 },
});
