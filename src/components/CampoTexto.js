import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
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
    etiqueta, icono, valor, onChangeText, onBlur, onFocus, error, estado = 'neutro',
    secure = false, editable = true, limpiable = false, onLimpiar, nota, children, style, requerido = false, ...props
  },
  ref,
) {
  const [verClave, setVerClave] = useState(false);
  const [enfocado, setEnfocado] = useState(false);

  const tieneError = estado === 'error';
  const tieneOk = estado === 'ok';
  const colorEstado = tieneError ? colors.danger : tieneOk ? contraste.acentoPositivo : colors.primary;
  const colorBorde = tieneError ? colors.danger : tieneOk ? contraste.acentoPositivo : enfocado ? colors.borderFocus : colors.border;
  const mostrarLimpiar = limpiable && editable && !secure && Boolean(valor);

  const manejarFocus = (e) => {
    setEnfocado(true);
    onFocus?.(e);
  };

  const manejarBlur = (e) => {
    setEnfocado(false);
    onBlur?.(e);
  };

  return (
    <View style={[styles.contenedor, style]}>
      {etiqueta ? (
        <Text style={[styles.etiqueta, enfocado && !tieneError && styles.etiquetaActiva, tieneError && styles.etiquetaError]}>
          {etiqueta}
          {requerido ? <Text style={styles.requerido}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.caja,
          { borderColor: colorBorde },
          enfocado && !tieneError && !tieneOk && styles.cajaActiva,
          enfocado && tieneError && styles.cajaError,
          enfocado && tieneOk && styles.cajaOk,
          !editable && styles.cajaBloqueada,
        ]}
      >
        <View style={[styles.indicador, { backgroundColor: enfocado || tieneError || tieneOk ? colorEstado : 'transparent' }]} />
        {icono ? (
          <FontAwesome
            name={icono}
            size={18}
            color={tieneError ? colors.danger : enfocado || tieneOk ? colorEstado : colors.textLight}
            style={styles.icono}
          />
        ) : null}
        <TextInput
          ref={ref}
          style={[styles.input, props.multiline && styles.inputMultilinea]}
          value={valor}
          onChangeText={onChangeText}
          onFocus={manejarFocus}
          onBlur={manejarBlur}
          editable={editable}
          secureTextEntry={secure && !verClave}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={props.accessibilityLabel || (requerido && etiqueta ? `${etiqueta}, obligatorio` : etiqueta)}
          accessibilityRequired={requerido || undefined}
          cursorColor={colors.primary}
          selectionColor={Platform.OS === 'ios' ? colors.primary : 'rgba(255,122,0,0.25)'}
          {...props}
        />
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
        {secure ? (
          <Pressable
            onPress={() => setVerClave((prev) => !prev)}
            style={({ pressed }) => [styles.accionCampo, pressed && styles.presionado]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <FontAwesome name={verClave ? 'eye-slash' : 'eye'} size={18} color={enfocado ? contraste.acentoClaro : colors.textMuted} />
          </Pressable>
        ) : null}
        {!secure && !mostrarLimpiar && tieneOk ? (
          <FontAwesome name="check-circle" size={17} color={contraste.acentoPositivo} style={styles.tilde} />
        ) : null}
      </View>

      {tieneError && error ? (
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
  contenedor: { width: '100%', marginBottom: 14 },
  etiqueta: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, marginBottom: 7, letterSpacing: 0.1 },
  etiquetaActiva: { color: contraste.acentoClaro },
  etiquetaError: { color: colors.danger },
  requerido: { color: colors.danger, fontFamily: fonts.bold },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 54,
    overflow: 'hidden',
  },
  cajaActiva: {
    backgroundColor: colors.cardBackground,
    ...Platform.select({
      ios: { shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 2 },
    }),
  },
  cajaError: { backgroundColor: '#FFF8F8' },
  cajaOk: { backgroundColor: '#FBFFFD' },
  cajaBloqueada: { backgroundColor: colors.borderLight },
  indicador: {
    position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 2,
  },
  icono: { marginRight: 10, width: 20, textAlign: 'center' },
  input: { flex: 1, minHeight: 48, fontFamily: fonts.regular, fontSize: 15, color: colors.textDark, paddingVertical: 0 },
  inputMultilinea: { minHeight: 90, paddingVertical: 12, textAlignVertical: 'top' },
  accionCampo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10, borderRadius: 10 },
  presionado: { opacity: 0.65, backgroundColor: colors.primarySoft },
  tilde: { marginLeft: 6 },
  filaError: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 7, gap: 6, paddingHorizontal: 2 },
  textoError: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.danger, lineHeight: 17 },
  nota: { marginTop: 5, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, lineHeight: 17, paddingHorizontal: 2 },
});
