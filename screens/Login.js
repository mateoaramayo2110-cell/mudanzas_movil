import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import CampoTexto from '../src/components/CampoTexto';
import ModalOlvideClave from './ModalOlvideClave';
import { useFormulario } from '../src/validation/useFormulario';
import { validarLogin } from '../src/validation/reglas';
import { mensajeErrorAuth } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

export default function Login({ navigation }) {
  // [S2.01] El formulario: correo y contraseña, manejados por useFormulario.
  // [S2.03] Si falta algo, el error aparece debajo del campo (nada de carteles que saltan)
  const { valores, errores, estado, esValido, cambiar, tocar, enviar } = useFormulario(
    { correo: '', clave: '' },
    validarLogin,
  );
  const [cargando, setCargando] = useState(false); // true mientras Firebase revisa los datos
  const [errorFirebase, setErrorFirebase] = useState(null); // ej. "No pudimos iniciar sesión…"
  const [olvideVisible, setOlvideVisible] = useState(false); // modal de "¿Olvidaste tu contraseña?"

  // (extra de Mateo) Arreglo del teclado en Android: cuando aparece, agrega espacio abajo para poder bajar
  const scrollViewRef = useRef(null);
  const claveRef = useRef(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidKeyboardPadding(e.endCoordinates ? e.endCoordinates.height : 260);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setAndroidKeyboardPadding(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToFieldAndroid = (yOffset) => {
    if (Platform.OS === 'android') {
      setTimeout(() => scrollViewRef.current?.scrollTo({ y: yOffset, animated: true }), 120);
    }
  };

  // Esto se ejecuta cuando tocás "Iniciar sesión"
  const handleLogin = async () => {
    if (cargando) return; // evita el doble toque
    setErrorFirebase(null);
    if (!enviar()) return; // si falta algo, se marca en rojo y no llamamos a Firebase

    Keyboard.dismiss();
    setCargando(true);
    try {
      // [S2.04] Le mandamos a Firebase el correo (sin espacios) y la clave TAL CUAL (no se recorta)
      await signInWithEmailAndPassword(auth, valores.correo.trim(), valores.clave);
      // Navigation se entera solo: si verificó el correo va al Inicio; si no, a "Verificá tu correo"
    } catch (error) {
      // [S2.05] Pasamos el código de Firebase a un mensaje en castellano.
      // Si el correo o la clave están mal, el mensaje es uno solo (no decimos cuál falló)
      console.log('Error de inicio de sesión:', error.code);
      setErrorFirebase(mensajeErrorAuth(error.code));
      setCargando(false);
    }
  };

  return (
    // [S2.09] KeyboardAvoidingView: en iPhone sube la pantalla cuando aparece el teclado
    <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* ScrollView: deja deslizar la pantalla para arriba y abajo */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.scrollContent,
          Platform.OS === 'android' && androidKeyboardPadding > 0 && { paddingBottom: androidKeyboardPadding + 50 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'android' ? 'on-drag' : 'interactive'}
        showsVerticalScrollIndicator={false}
      >
        {/* [S2.01] La tarjeta blanca centrada con todo el login adentro */}
        <View style={styles.card}>
          {/* [S1.08] El logo del camión; "contain" hace que entre entero sin deformarse */}
          <Image
            source={require('../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Logo de Mudanzas Salta"
          />

          <Text style={styles.title} accessibilityRole="header">¡Bienvenido a Mudanzas Salta!</Text>
          <Text style={styles.subtitle}>Ingresá tu correo y tu contraseña para continuar</Text>

          {/* [S2.01] Campo del correo */}
          <CampoTexto
            etiqueta="Correo electrónico" icono="envelope" placeholder="usuario@dominio.com"
            valor={valores.correo} onChangeText={(v) => cambiar('correo', v.toLowerCase())} onBlur={() => tocar('correo')}
            error={errores.correo} estado={estado('correo')}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
            autoComplete="email" textContentType="emailAddress"
            returnKeyType="next" onSubmitEditing={() => claveRef.current?.focus()}
            onFocus={() => scrollToFieldAndroid(0)}
          />

          {/* [S2.01] [S2.02] Campo de la contraseña, con el ojito para verla */}
          <CampoTexto
            ref={claveRef}
            etiqueta="Contraseña" icono="lock" placeholder="Tu contraseña" secure
            valor={valores.clave} onChangeText={(v) => cambiar('clave', v)} onBlur={() => tocar('clave')}
            error={errores.clave} estado={estado('clave')}
            autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
            returnKeyType="go" onSubmitEditing={handleLogin}
            onFocus={() => scrollToFieldAndroid(140)}
          />

          {/* Link para recuperar la clave: abre un modal */}
          <TouchableOpacity style={styles.olvide} onPress={() => setOlvideVisible(true)} accessibilityRole="button">
            <Text style={styles.olvideTexto}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>

          {/* Error de Firebase: en el formulario, arriba del botón */}
          {errorFirebase ? (
            <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
              <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
              <Text style={styles.errorGeneralTexto}>{errorFirebase}</Text>
            </View>
          ) : null}

          {/* [S2.01] Botón de ingresar: naranja apagado hasta que estén los dos datos; mientras espera muestra la ruedita */}
          <TouchableOpacity
            style={[styles.button, !esValido && styles.buttonApagado]}
            onPress={handleLogin}
            activeOpacity={0.85}
            disabled={cargando}
            accessibilityRole="button"
            accessibilityState={{ disabled: !esValido || cargando, busy: cargando }}
          >
            {cargando ? (
              <View style={styles.cargando}>
                <ActivityIndicator size="small" color={!esValido ? contraste.deshabilitado : contraste.sobrePrimary} />
                <Text style={[styles.buttonText, !esValido && styles.buttonTextApagado]}>Iniciando sesión…</Text>
              </View>
            ) : (
              <Text style={[styles.buttonText, !esValido && styles.buttonTextApagado]}>Iniciar sesión</Text>
            )}
          </TouchableOpacity>

          {/* [S2.06] Enlace para ir al registro: navigate('Registro') abre esa pantalla */}
          <TouchableOpacity
            style={styles.signUpButton}
            onPress={() => navigation.navigate('Registro')}
            activeOpacity={0.7}
            disabled={cargando}
            accessibilityRole="button"
          >
            <Text style={styles.signUpText}>
              ¿No tenés cuenta? <Text style={styles.signUpTextBold}>Registrate</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ModalOlvideClave visible={olvideVisible} correoInicial={valores.correo} onCerrar={() => setOlvideVisible(false)} />
    </KeyboardAvoidingView>
  );
}

// Estilos de la pantalla. Los colores salen de colors.js [S1.05] y las letras de fonts.js [S1.06]
const styles = StyleSheet.create({
  keyboardContainer: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingVertical: 30 },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    // [S2.09] Sombras "duales": Android e iPhone hacen las sombras distinto, así que ponemos una para cada uno
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 4 }, // en Android la sombra se hace con elevation
    }),
  },
  logo: { width: 220, height: 110, marginBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textDark, textAlign: 'center' }, // [S1.06] Poppins negrita
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginBottom: 20, textAlign: 'center' },
  olvide: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center', marginTop: -4 },
  olvideTexto: { fontFamily: fonts.semiBold, fontSize: 13, color: contraste.acentoClaro },
  errorGeneral: {
    flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%',
    backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12, marginTop: 4,
  },
  errorGeneralTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg },
  button: {
    backgroundColor: colors.primary, // [S1.05] botón naranja de la marca
    width: '100%',
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    ...Platform.select({
      ios: { shadowColor: colors.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 5 },
      android: { elevation: 3 },
    }),
  },
  buttonApagado: { backgroundColor: colors.primarySoft, elevation: 0, shadowOpacity: 0 },
  cargando: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Blanco sobre el naranja (preferencia visual); naranja apagado sobre fondo naranja suave cuando está deshabilitado.
  buttonText: { color: contraste.sobrePrimary, fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.5 }, // [S1.06] Poppins negrita
  buttonTextApagado: { color: contraste.deshabilitado },
  signUpButton: { marginTop: 20, minHeight: 44, justifyContent: 'center' },
  signUpText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },
  signUpTextBold: { fontFamily: fonts.bold, color: contraste.acentoClaro }, // [S1.05] "Registrate" en naranja oscuro
});
