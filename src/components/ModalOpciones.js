import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Ventanita con una lista para elegir una opción (la foto, el tipo de vehículo, el estado…)
// opciones: [{ valor, texto, icono? }]
// seleccionado: el valor elegido ahora, se marca con un tilde
export default function ModalOpciones({ visible, titulo, opciones, seleccionado, onElegir, onCerrar }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <Pressable style={styles.fondo} onPress={onCerrar} accessibilityViewIsModal>
        <Pressable style={styles.tarjeta} onPress={() => {}}>
          <View style={styles.encabezado}>
            <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>
            <Pressable
              onPress={onCerrar}
              style={({ pressed }) => [styles.cerrar, pressed && styles.presionado]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <FontAwesome name="times" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          {opciones.map((op) => {
            const elegido = op.valor === seleccionado;
            return (
              <Pressable
                key={op.valor}
                style={({ pressed }) => [
                  styles.opcion,
                  elegido && styles.opcionElegida,
                  pressed && styles.opcionPresionada,
                ]}
                onPress={() => onElegir(op.valor)}
                accessibilityRole="button"
                accessibilityState={{ selected: elegido }}
              >
                {op.icono ? <FontAwesome name={op.icono} size={18} color={contraste.acentoClaro} style={styles.icono} /> : null}
                <Text style={[styles.texto, elegido && styles.textoElegido]}>{op.texto}</Text>
                {elegido ? <FontAwesome name="check" size={16} color={contraste.acentoClaro} /> : null}
              </Pressable>
            );
          })}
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
    paddingVertical: 12,
    paddingHorizontal: 16,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  titulo: { fontFamily: fonts.bold, fontSize: 18, color: colors.textDark, flex: 1 },
  cerrar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  presionado: { opacity: 0.65 },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: colors.surfaceMuted,
  },
  opcionElegida: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border },
  opcionPresionada: { opacity: 0.8 },
  icono: { width: 26, textAlign: 'center', marginRight: 10 },
  texto: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.textDark },
  textoElegido: { fontFamily: fonts.bold, color: colors.primaryDark },
});
