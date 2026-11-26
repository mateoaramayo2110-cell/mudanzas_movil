import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Ventanita para preguntar "¿seguro?" antes de hacer algo importante
// (dar de baja, reactivar, salir sin guardar, cerrar sesión).
// peligro: el botón de confirmar sale en rojo
// procesando: bloquea el cierre y muestra carga mientras termina la acción
export default function ModalConfirmar({
  visible, titulo, mensaje, textoConfirmar = 'Confirmar', textoCancelar = 'Cancelar',
  peligro = false, procesando = false, onConfirmar, onCancelar,
}) {
  const cerrar = procesando ? undefined : onCancelar;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cerrar || (() => {})}>
      {/* Tocar afuera de la tarjeta es lo mismo que cancelar (salvo si está procesando) */}
      <Pressable style={styles.fondo} onPress={cerrar} accessibilityViewIsModal>
        <Pressable style={styles.tarjeta} onPress={() => {}}>
          <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>
          {mensaje ? <Text style={styles.mensaje}>{mensaje}</Text> : null}
          <View style={styles.botones}>
            <Pressable
              style={({ pressed }) => [
                styles.boton,
                styles.botonCancelar,
                procesando && styles.deshabilitado,
                pressed && !procesando && styles.presionado,
              ]}
              onPress={cerrar}
              disabled={procesando}
              accessibilityRole="button"
              accessibilityState={{ disabled: procesando }}
            >
              <Text style={styles.textoCancelar}>{textoCancelar}</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.boton,
                peligro ? styles.botonPeligro : styles.botonPrimario,
                pressed && !procesando && styles.presionado,
              ]}
              onPress={procesando ? undefined : onConfirmar}
              disabled={procesando}
              accessibilityRole="button"
              accessibilityState={{ disabled: procesando, busy: procesando }}
            >
              {procesando ? (
                <View style={styles.filaCargando}>
                  <ActivityIndicator size="small" color={peligro ? contraste.sobreDanger : contraste.sobrePrimary} />
                  <Text style={[styles.textoConfirmar, !peligro && styles.textoConfirmarPrimario]}>
                    {textoConfirmar}
                  </Text>
                </View>
              ) : (
                <Text style={[styles.textoConfirmar, !peligro && styles.textoConfirmarPrimario]}>
                  {textoConfirmar}
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  tarjeta: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    padding: 22,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  titulo: { fontFamily: fonts.bold, fontSize: 18, color: colors.textDark, marginBottom: 8 },
  mensaje: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted, lineHeight: 21 },
  botones: { flexDirection: 'row', gap: 10, marginTop: 20 },
  boton: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  botonCancelar: { backgroundColor: colors.borderLight },
  botonPrimario: { backgroundColor: colors.primary },
  botonPeligro: { backgroundColor: colors.danger },
  deshabilitado: { opacity: 0.6 },
  presionado: { opacity: 0.82 },
  filaCargando: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textoCancelar: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textDark, textAlign: 'center' },
  textoConfirmar: { fontFamily: fonts.bold, fontSize: 15, color: contraste.sobreDanger, textAlign: 'center' },
  // Blanco sobre rojo y sobre naranja, igual que el resto de la app.
  textoConfirmarPrimario: { color: contraste.sobrePrimary },
});
