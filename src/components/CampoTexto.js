import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import colors, { contraste } from '../theme/colors';
import fonts from '../theme/fonts';

// Campo de texto reutilizable: etiqueta arriba, ícono, lo que escribís y el error DEBAJO del campo.
// estado: 'neutro' | 'error' | 'ok' (lo calcula useFormulario)
// secure: si es una contraseña, oculta lo escrito y muestra el ojito
// limpiable: muestra una "×" cuando hay texto para vaciar rápido (ej. en buscadores)
// children: lo que quieras mostrar abajo (sugerencias, requisitos de la clave, contador…)
const CampoTexto = forwardRef(function CampoTexto(
  {
    etiqueta, icono, valor, onChangeText, onBlur, error, estado = 'neutro',
    secure = false, editable = true, limpiable = false, onLimpiar, nota, children, style, ...props
  },
  ref,
) {
  const [verClave, setVerClave] = useState(false);

  // El borde cambia de color según cómo está el campo
  const colorBorde = estado === 'error' ? colors.danger : estado === 'ok' ? contraste.acentoPositivo : colors.border;
  const mostrarLimpiar = limpiable && editable && !secure && Boolean(valor);

  return (
    <View style={[styles.contenedor, style]}>
      {etiqueta ? <Text style={styles.etiqueta}>{etiqueta}</Text> : null}
      <View style={[styles.caja, { borderColor: colorBorde }, !editable && styles.cajaBloqueada]}>
        {icono ? <FontAwesome name={icono} size={18} color={contraste.acentoClaro} style={styles.icono} /> : null}
        <TextInput
          ref={ref}
          style={[styles.input, props.multiline && styles.inputMultilinea]}
          value={valor}
          onChangeText={onChangeText}
          onBlur={onBlur}
          editable={editable}
          secureTextEntry={secure && !verClave}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={props.accessibilityLabel || etiqueta}
          {...props}
        />
        {/* Botón para limpiar rápido el campo (por ejemplo en el buscador) */}
        {mostrarLimpiar ? (
          <Pressable
            onPress={() => (onLimpiar ? onLimpiar() : onChangeText?.(''))}
            style={({ pressed }) => [styles.accionCampo, pressed && styles.presionado]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Limpiar ${etiqueta || 'búsqueda'}`}
          >
            <FontAwesome name="times-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {/* El ojito para ver u ocultar la contraseña (zona de 48x48 para tocarlo fácil) */}
        {secure ? (
          <Pressable
            onPress={() => setVerClave((prev) => !prev)}
            style={({ pressed }) => [styles.accionCampo, pressed && styles.presionado]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <FontAwesome name={verClave ? 'eye-slash' : 'eye'} size={18} color={contraste.acentoClaro} />
          </Pressable>
        ) : null}
        {/* Tilde verde cuando el campo está bien */}
        {!secure && !mostrarLimpiar && estado === 'ok' ? (
          <FontAwesome name="check" size={16} color={contraste.acentoPositivo} style={styles.tilde} />
        ) : null}
      </View>

      {/* El error va debajo del campo, en rojo y con ícono (no solo color: también texto) */}
      {estado === 'error' && error ? (
        <View style={styles.filaError} accessibilityLiveRegion="polite">
          <FontAwesome name="exclamation-circle" size={14} color={colors.danger} />
          <Text style={styles.textoError}>{error}</Text>
        </View>
      ) : null}
      {nota ? <Text style={styles.nota}>{nota}</Text> : null}
      {children}
    </View>
  );
});

export default CampoTexto;

const styles = StyleSheet.create({
  contenedor: { width: '100%', marginBottom: 12 },
  etiqueta: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textDark, marginBottom: 6 },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  cajaBloqueada: { backgroundColor: colors.borderLight },
  icono: { marginRight: 10, width: 20, textAlign: 'center' },
  input: { flex: 1, minHeight: 48, fontFamily: fonts.regular, fontSize: 15, color: colors.textDark },
  inputMultilinea: { minHeight: 90, paddingVertical: 10, textAlignVertical: 'top' },
  accionCampo: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
  presionado: { opacity: 0.65 },
  tilde: { marginLeft: 6 },
  filaError: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  textoError: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
  nota: { marginTop: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
});
