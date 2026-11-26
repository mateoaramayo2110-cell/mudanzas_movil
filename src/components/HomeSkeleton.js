import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const CIFRAS = [0, 1, 2];
const FILAS = [0, 1, 2];

const FilaFlota = memo(function FilaFlota() {
  return (
    <View style={styles.fila}>
      <Hueso forma="miniatura" />
      <View style={styles.filaDatos}>
        <Hueso forma="corta" estilo={styles.patente} />
        <Hueso forma="larga" estilo={styles.modelo} />
      </View>
      <Hueso forma="chip" />
    </View>
  );
});

// Se usa dentro de la tarjeta "Pulso de la flota" del inicio real.
export function ResumenSkeleton() {
  return (
    <View>
      <Hueso forma="corta" estilo={styles.etiqueta} />
      <View style={styles.cifras}>
        {CIFRAS.map((i) => (
          <View key={i} style={styles.cifra}>
            <Hueso forma="numero" />
            <Hueso forma="linea" estilo={styles.cifraEtiqueta} />
          </View>
        ))}
      </View>
    </View>
  );
}

// También se usa dentro de la sección "En movimiento" del inicio real.
export function FilasFlotaSkeleton() {
  return (
    <View>
      {FILAS.map((i) => <FilaFlota key={i} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: { height: 14, marginBottom: 14 },
  cifras: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  cifra: { alignItems: 'center', gap: 6 },
  cifraEtiqueta: { width: 46, height: 10 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  filaDatos: { flex: 1, gap: 8 },
  patente: { height: 14 },
  modelo: { height: 12 },
});
