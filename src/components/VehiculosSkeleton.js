import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Esqueleto, { Hueso } from './Esqueleto';
import colors from '../theme/colors';

const FILAS = [0, 1, 2, 3];

// Cada tarjeta replica la fila real: miniatura, patente/modelo y estado.
// Las filas son idénticas, así que se memorizan para no recrear estilos.
const TarjetaSkeleton = memo(function TarjetaSkeleton() {
  return (
    <View style={styles.tarjeta}>
      <View style={styles.fila}>
        <Hueso forma="foto" />
        <View style={styles.datos}>
          <Hueso forma="corta" estilo={styles.lineaCorta} />
          <Hueso forma="larga" estilo={styles.lineaLarga} />
          <Hueso forma="media" estilo={styles.lineaMedia} />
        </View>
        <Hueso forma="chip" />
      </View>
    </View>
  );
});

// Tarjetas placeholder mientras Firestore responde por primera vez (evita un spinner solitario)
function VehiculosSkeletonBase() {
  return (
    <Esqueleto etiqueta="Cargando vehículos…" estilo={styles.lista}>
      {FILAS.map((i) => <TarjetaSkeleton key={i} />)}
    </Esqueleto>
  );
}

export default memo(VehiculosSkeletonBase);

const styles = StyleSheet.create({
  lista: { width: '100%', paddingHorizontal: 16, paddingTop: 4 },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 16, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  datos: { flex: 1, gap: 8 },
  lineaCorta: { height: 16 },
  lineaLarga: { height: 14 },
  lineaMedia: { height: 12 },
});
