import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Keyboard,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import CampoTexto from '../src/components/CampoTexto';
import Boton, { BotonIcono, BotonTexto } from '../src/components/Boton';
import EntradaAnimada from '../src/components/EntradaAnimada';
import LogoMarca from '../src/components/LogoMarca';
import ModalOlvideClave from './ModalOlvideClave';
import { useFormulario } from '../src/validation/useFormulario';
import { validarLogin } from '../src/validation/reglas';
import { mensajeErrorAuth } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

export default function Login({ navigation }) {
  const { valores, errores, estado, esValido, cambiar, tocar, enviar } = useFormulario(
    { correo: '', clave: '' },
    validarLogin,
    { mostrarOk: false },
  );
  const [cargando, setCargando] = useState(false);
  const [errorFirebase, setErrorFirebase] = useState(null);
  const [olvideVisible, setOlvideVisible] = useState(false);

  const scrollViewRef = useRef(null);
  const claveRef = useRef(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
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

  const handleLogin = async () => {
    if (cargando) return;
    setErrorFirebase(null);
    if (!enviar()) return;

    Keyboard.dismiss();
    setCargando(true);
    try {
      await signInWithEmailAndPassword(auth, valores.correo.trim(), valores.clave);
    } catch (error) {
      console.log('Error de inicio de sesión:', error.code);
      setErrorFirebase(mensajeErrorAuth(error.code));
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        <View style={styles.hero}>
          <View style={styles.heroDecorA} accessible={false} />
          <View style={styles.heroDecorB} accessible={false} />
          <EntradaAnimada delay={0}>
            <LogoMarca ancho={168} alto={78} style={styles.logoMarca} />
          </EntradaAnimada>
          <EntradaAnimada delay={50}>
            <Text style={styles.eyebrow}>Acceso</Text>
            <Text style={styles.heroTitle} accessibilityRole="header">Bienvenido de vuelta</Text>
            <Text style={styles.heroSubtitle}>Ingresá a tu cuenta para gestionar la flota.</Text>
          </EntradaAnimada>
        </View>

        <EntradaAnimada delay={100} style={styles.cardWrap}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Iniciar sesión</Text>
            <Text style={styles.cardSubtitle}>Usá el correo y contraseña de tu cuenta.</Text>

            <CampoTexto
              etiqueta="Correo electrónico"
              icono="envelope"
              placeholder="usuario@dominio.com"
              valor={valores.correo}
              onChangeText={(v) => cambiar('correo', v.toLowerCase())}
              onBlur={() => tocar('correo')}
              error={errores.correo}
              estado={estado('correo')}
              requerido
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => claveRef.current?.focus()}
              onFocus={() => scrollToFieldAndroid(0)}
            />

            <CampoTexto
              ref={claveRef}
              etiqueta="Contraseña"
              icono="lock"
              placeholder="Tu contraseña"
              secure
              valor={valores.clave}
              onChangeText={(v) => cambiar('clave', v)}
              onBlur={() => tocar('clave')}
              error={errores.clave}
              estado={estado('clave')}
              requerido
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
              onFocus={() => scrollToFieldAndroid(140)}
            />

            <View style={styles.filaAuxiliar}>
              <Pressable
                style={({ pressed }) => [styles.olvide, pressed && styles.presionado]}
                onPress={() => setOlvideVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Recuperar contraseña"
                hitSlop={6}
              >
                <Text style={styles.olvideTexto}>¿Olvidaste tu contraseña?</Text>
              </Pressable>
            </View>

            {errorFirebase ? (
              <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
                <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
                <Text style={styles.errorGeneralTexto}>{errorFirebase}</Text>
              </View>
            ) : null}

            <Boton
              variant="primario"
              onPress={handleLogin}
              deshabilitado={!esValido}
              cargando={cargando}
              accessibilityLabel="Iniciar sesión"
              style={styles.botonPrincipal}
            >
              <BotonIcono name="sign-in" />
              <BotonTexto>{cargando ? 'Iniciando sesión…' : 'Iniciar sesión'}</BotonTexto>
            </Boton>

            <View style={styles.divisor}>
              <View style={styles.divisorLinea} />
              <Text style={styles.divisorTexto}>o</Text>
              <View style={styles.divisorLinea} />
            </View>

            <Pressable
              style={({ pressed }) => [styles.signUpButton, pressed && styles.presionado]}
              onPress={() => navigation.navigate('Registro')}
              disabled={cargando}
              accessibilityRole="button"
              accessibilityLabel="Ir a crear cuenta"
            >
              <Text style={styles.signUpText}>
                ¿No tenés cuenta? <Text style={styles.signUpTextBold}>Registrate</Text>
              </Text>
            </Pressable>
          </View>
        </EntradaAnimada>
      </ScrollView>

      <ModalOlvideClave visible={olvideVisible} correoInicial={valores.correo} onCerrar={() => setOlvideVisible(false)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 72,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  heroDecorA: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -30,
  },
  heroDecorB: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)', bottom: 16, left: -35,
  },
  logoMarca: { alignSelf: 'flex-start', marginBottom: 20 },
  eyebrow: {
    fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.82)',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  heroTitle: { fontFamily: fonts.bold, fontSize: 30, color: contraste.sobrePrimary, marginTop: 6 },
  heroSubtitle: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 6, lineHeight: 21 },
  cardWrap: { paddingHorizontal: 20, marginTop: -40 },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 24,
    padding: 22,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16 },
      android: { elevation: 4 },
    }),
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.textDark },
  cardSubtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: 20, lineHeight: 20 },
  filaAuxiliar: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: -2, marginBottom: 4 },
  olvide: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  olvideTexto: { fontFamily: fonts.semiBold, fontSize: 13, color: contraste.acentoClaro },
  errorGeneral: {
    flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%',
    backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12, marginTop: 8, marginBottom: 4,
  },
  errorGeneralTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg, lineHeight: 18 },
  botonPrincipal: { marginTop: 14 },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginBottom: 6 },
  divisorLinea: { flex: 1, height: 1, backgroundColor: colors.borderLight },
  divisorTexto: { fontFamily: fonts.medium, fontSize: 12, color: colors.textLight, textTransform: 'uppercase' },
  signUpButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  signUpText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },
  signUpTextBold: { fontFamily: fonts.bold, color: contraste.acentoClaro },
  presionado: { opacity: 0.75 },
});
