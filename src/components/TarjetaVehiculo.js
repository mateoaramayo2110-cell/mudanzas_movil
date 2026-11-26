import React, { memo } from 'react';
import { View, Text, Pressable, Image, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { formatearCapacidad, formatearKilometraje } from '../utils/vehiculos';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Estilos precalculados por estado (evita crear objetos de estilo inline en cada render de la lista)
const ESTILOS_ESTADO = {
  'Disponible': {
    badge: { backgroundColor: colors.successBg },
    punto: { backgroundColor: colors.success },
    texto: { color: contraste.acentoPositivo },
  },
  'En Viaje': {
    badge: { backgroundColor: colors.primarySoft },
    punto: { backgroundColor: colors.primary },
    texto: { color: contraste.acentoClaro },
  },
  'En Mantenimiento': {
    badge: { backgroundColor: '#FFF8E1' },
    punto: { backgroundColor: colors.warning },
    texto: { color: '#795500' },
  },
  'Fuera de Servicio': {
    badge: { backgroundColor: colors.dangerBg },
    punto: { backgroundColor: colors.danger },
    texto: { color: contraste.sobreDangerBg },
  },
};

const ESTILO_ESTADO_DEFECTO = {
  badge: { backgroundColor: colors.borderLight },
  punto: { backgroundColor: colors.textMuted },
  texto: { color: colors.textDark },
};

// Tarjeta de vehículo memorizada para mantener el scroll fluido en listas largas
function TarjetaVehiculo({ vehiculo, onEditar, onAccionEstado }) {
  const dadoDeBaja = vehiculo.estado === 'Fuera de Servicio';
  const estiloEstado = ESTILOS_ESTADO[vehiculo.estado] || ESTILO_ESTADO_DEFECTO;

  const detallesExtra = [];
  if (vehiculo.anio !== undefined && vehiculo.anio !== null) detallesExtra.push(String(vehiculo.anio));
  if (vehiculo.kilometraje !== undefined && vehiculo.kilometraje !== null) {
    detallesExtra.push(formatearKilometraje(vehiculo.kilometraje));
  }

  return (
    <View style={[styles.tarjeta, dadoDeBaja && styles.tarjetaBaja]}>
      <Pressable
        style={({ pressed }) => [styles.filaTarjeta, pressed && styles.presionado]}
        onPress={() => onEditar(vehiculo.patente)}
        accessibilityRole="button"
        accessibilityLabel={`Ver o editar vehículo ${vehiculo.patente}, ${vehiculo.marcaModelo}`}
      >
        {vehiculo.foto ? (
          <Image
            source={{ uri: vehiculo.foto }}
            style={styles.foto}
            accessibilityLabel={`Foto del vehículo ${vehiculo.patente}`}
          />
        ) : (
          <View style={[styles.foto, styles.sinFoto]} accessible={false}>
            <FontAwesome name="truck" size={26} color={colors.primaryDark} />
          </View>
        )}
        <View style={styles.datos}>
          <View style={styles.filaPatente}>
            <Text style={styles.patente}>{vehiculo.patente}</Text>
            <View style={[styles.estado, estiloEstado.badge]}>
              <View style={[styles.punto, estiloEstado.punto]} />
              <Text style={[styles.estadoTexto, estiloEstado.texto]}>{vehiculo.estado}</Text>
            </View>
          </View>
          <Text style={styles.modelo} numberOfLines={1}>
            {vehiculo.marcaModelo} · {vehiculo.tipo}
          </Text>
          <Text style={styles.capacidad}>{formatearCapacidad(vehiculo.capacidadKg, vehiculo.capacidadM3)}</Text>
          {detallesExtra.length > 0 ? (
            <Text style={styles.detallesExtra} numberOfLines={1}>
              {detallesExtra.join(' · ')}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.acciones}>
        <Pressable
          style={({ pressed }) => [styles.accion, pressed && styles.presionado]}
          onPress={() => onEditar(vehiculo.patente)}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${vehiculo.patente}`}
        >
          <FontAwesome name="pencil" size={16} color={colors.primaryDark} />
          <Text style={styles.accionTexto}>Editar</Text>
        </Pressable>
        {dadoDeBaja ? (
          <Pressable
            style={({ pressed }) => [styles.accion, pressed && styles.presionado]}
            onPress={() => onAccionEstado('reactivar', vehiculo.patente)}
            accessibilityRole="button"
            accessibilityLabel={`Reactivar ${vehiculo.patente}`}
          >
            <FontAwesome name="undo" size={16} color={colors.successDark} />
            <Text style={[styles.accionTexto, styles.textoReactivar]}>Reactivar</Text>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.accion, pressed && styles.presionado]}
            onPress={() => onAccionEstado('baja', vehiculo.patente)}
            accessibilityRole="button"
            accessibilityLabel={`Dar de baja ${vehiculo.patente}`}
          >
            <FontAwesome name="ban" size={16} color={colors.danger} />
            <Text style={[styles.accionTexto, styles.textoBaja]}>Dar de baja</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default memo(TarjetaVehiculo);

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  tarjetaBaja: { opacity: 0.78 },
  filaTarjeta: { flexDirection: 'row', gap: 12 },
  presionado: { opacity: 0.75 },
  foto: { width: 68, height: 68, borderRadius: 12 },
  sinFoto: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  datos: { flex: 1, minWidth: 0 },
  filaPatente: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  patente: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textDark,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  punto: { width: 8, height: 8, borderRadius: 4 },
  estadoTexto: { fontFamily: fonts.semiBold, fontSize: 11 },
  modelo: { fontFamily: fonts.medium, fontSize: 14, color: colors.textDark, marginTop: 2 },
  capacidad: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  detallesExtra: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  acciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 6,
  },
  accion: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
  accionTexto: { fontFamily: fonts.semiBold, fontSize: 14, color: contraste.acentoClaro },
  textoReactivar: { color: contraste.acentoPositivo },
  textoBaja: { color: colors.danger },
});
