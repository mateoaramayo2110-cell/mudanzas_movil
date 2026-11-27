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
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import CampoTexto from '../src/components/CampoTexto';
import Boton, { BotonIcono, BotonTexto } from '../src/components/Boton';
import EntradaAnimada from '../src/components/EntradaAnimada';
import LogoMarca from '../src/components/LogoMarca';
import { useFormulario } from '../src/validation/useFormulario';
import { validarRegistro, sugerirCorreo, requisitosClave } from '../src/validation/reglas';
import { guardarPerfilLocal } from '../src/services/perfil';
import { mensajeErrorAuth } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const REQUISITOS = [
  ['largo', '8 caracteres o más'],
  ['mayuscula', 'Una mayúscula'],
  ['minuscula', 'Una minúscula'],
  ['numero', 'Un número'],
  ['simbolo', 'Un símbolo (!, @, #…)'],
];

export default function SignUp({ navigation }) {
  const { valores, errores, estado, esValido, cambiar, tocar, enviar } = useFormulario(
    { nombre: '', apellido: '', correo: '', telefono: '', clave: '', confirmar: '' },
    validarRegistro,
    { okInmediato: true },
  );
  const [cargando, setCargando] = useState(false);
  const [errorFirebase, setErrorFirebase] = useState(null);

  const sugerencia = sugerirCorreo(valores.correo);
  const requisitos = requisitosClave(valores.clave);

  const scrollViewRef = useRef(null);
  const apellidoRef = useRef(null);
  const correoRef = useRef(null);
  const telefonoRef = useRef(null);
  const claveRef = useRef(null);
  const confirmarRef = useRef(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);
  const posiciones = useRef({});
  const guardarY = (campo) => (e) => { posiciones.current[campo] = e.nativeEvent.layout.y; };

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidKeyboardPadding(e.endCoordinates ? e.endCoordinates.height : 280);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setAndroidKeyboardPadding(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const bajarHasta = (campo) => {
    if (Platform.OS !== 'android') return;
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: Math.max(0, (posiciones.current[campo] || 0) + 40), animated: true });
    }, 120);
  };

  const handleSignUp = async () => {
    if (cargando) return;
    setErrorFirebase(null);
    if (!enviar()) return;

    Keyboard.dismiss();
    setCargando(true);
    try {
      const { user } = await createUserWithEmailAndPassword(auth, valores.correo.trim(), valores.clave);
      try {
        await updateProfile(user, { displayName: `${valores.nombre.trim()} ${valores.apellido.trim()}` });
        await guardarPerfilLocal(user.uid, {
          nombre: valores.nombre.trim(),
          apellido: valores.apellido.trim(),
          telefono: valores.telefono.trim(),
        });
      } catch (e) {
        console.log('No se pudo guardar el nombre:', e.code);
      }
      try {
        await sendEmailVerification(user);
      } catch (e) {
        console.log('No se pudo mandar el correo de verificación:', e.code);
      }
    } catch (error) {
      console.log('Error de registro:', error.code);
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
          Platform.OS === 'android' && androidKeyboardPadding > 0 && { paddingBottom: androidKeyboardPadding + 60 },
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
            <Text style={styles.eyebrow}>Registro</Text>
            <Text style={styles.heroTitle} accessibilityRole="header">Creá tu cuenta</Text>
            <Text style={styles.heroSubtitle}>Completá tus datos para empezar a usar la app.</Text>
          </EntradaAnimada>
        </View>

        <EntradaAnimada delay={100} style={styles.cardWrap}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tus datos</Text>
            <Text style={styles.cardSubtitle}>Solo te va a tomar un minuto.</Text>

            <View style={styles.fila} onLayout={guardarY('nombre')}>
              <CampoTexto
                etiqueta="Nombre" icono="user" placeholder="Ej. María José"
                valor={valores.nombre} onChangeText={(v) => cambiar('nombre', v)} onBlur={() => tocar('nombre')}
                error={errores.nombre} estado={estado('nombre')}
                requerido
                maxLength={50}
                autoComplete="given-name" textContentType="givenName"
                returnKeyType="next" onSubmitEditing={() => apellidoRef.current?.focus()}
                onFocus={() => bajarHasta('nombre')}
              />
            </View>

            <View style={styles.fila} onLayout={guardarY('apellido')}>
              <CampoTexto
                ref={apellidoRef}
                etiqueta="Apellido" icono="user" placeholder="Ej. Pérez-Gómez"
                valor={valores.apellido} onChangeText={(v) => cambiar('apellido', v)} onBlur={() => tocar('apellido')}
                error={errores.apellido} estado={estado('apellido')}
                requerido
                maxLength={80}
                autoComplete="family-name" textContentType="familyName"
                returnKeyType="next" onSubmitEditing={() => correoRef.current?.focus()}
                onFocus={() => bajarHasta('apellido')}
              />
            </View>

            <View style={styles.fila} onLayout={guardarY('correo')}>
              <CampoTexto
                ref={correoRef}
                etiqueta="Correo electrónico" icono="envelope" placeholder="usuario@dominio.com"
                valor={valores.correo}
                onChangeText={(v) => cambiar('correo', v.toLowerCase())}
                onBlur={() => tocar('correo')}
                error={errores.correo} estado={estado('correo')}
                requerido
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                autoComplete="email" textContentType="emailAddress"
                returnKeyType="next" onSubmitEditing={() => telefonoRef.current?.focus()}
                onFocus={() => bajarHasta('correo')}
              >
                {sugerencia ? (
                  <Pressable
                    onPress={() => { cambiar('correo', sugerencia); tocar('correo'); }}
                    style={({ pressed }) => [styles.sugerencia, pressed && styles.presionado]}
                    accessibilityRole="button"
                    accessibilityLabel={`Usar correo sugerido ${sugerencia}`}
                  >
                    <FontAwesome name="lightbulb-o" size={15} color={contraste.acentoClaro} />
                    <Text style={styles.sugerenciaTexto}>
                      ¿Quisiste decir <Text style={styles.sugerenciaCorreo}>{sugerencia}</Text>?
                    </Text>
                  </Pressable>
                ) : null}
              </CampoTexto>
            </View>

            <View style={styles.fila} onLayout={guardarY('telefono')}>
              <CampoTexto
                ref={telefonoRef}
                etiqueta="Teléfono" icono="phone" placeholder="10 dígitos o +549..."
                valor={valores.telefono}
                onChangeText={(v) => cambiar('telefono', v)}
                onBlur={() => tocar('telefono')}
                error={errores.telefono} estado={estado('telefono')}
                requerido
                keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber"
                maxLength={13}
                nota={
                  valores.telefono.startsWith('+')
                    ? 'Formato internacional: entre 11 y 13 caracteres (+ y números)'
                    : '10 dígitos sin espacios ni guiones (o empezá con "+" para internacional)'
                }
                returnKeyType="next" onSubmitEditing={() => claveRef.current?.focus()}
                onFocus={() => bajarHasta('telefono')}
              />
            </View>

            <View style={styles.fila} onLayout={guardarY('clave')}>
              <CampoTexto
                ref={claveRef}
                etiqueta="Contraseña" icono="lock" placeholder="Mínimo 8 caracteres" secure
                valor={valores.clave} onChangeText={(v) => cambiar('clave', v)} onBlur={() => tocar('clave')}
                error={errores.clave} estado={estado('clave')}
                requerido
                autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
                returnKeyType="next" onSubmitEditing={() => confirmarRef.current?.focus()}
                onFocus={() => bajarHasta('clave')}
              >
                {valores.clave ? (
                  <View style={styles.requisitos}>
                    {REQUISITOS.map(([clave, texto]) => {
                      const ok = requisitos[clave];
                      const color = ok ? contraste.acentoPositivo : estado('clave') === 'error' ? colors.danger : colors.textLight;
                      return (
                        <View key={clave} style={styles.requisito}>
                          <FontAwesome name={ok ? 'check-circle' : 'circle-o'} size={14} color={color} />
                          <Text style={[styles.requisitoTexto, ok && styles.requisitoOk]}>{texto}</Text>
                        </View>
                      );
                    })}
                  </View>
                ) : null}
              </CampoTexto>
            </View>

            <View style={styles.fila} onLayout={guardarY('confirmar')}>
              <CampoTexto
                ref={confirmarRef}
                etiqueta="Confirmar contraseña" icono="lock" placeholder="Repetí tu contraseña" secure
                valor={valores.confirmar} onChangeText={(v) => cambiar('confirmar', v)} onBlur={() => tocar('confirmar')}
                error={errores.confirmar} estado={estado('confirmar')}
                requerido
                autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
                returnKeyType="go" onSubmitEditing={handleSignUp}
                onFocus={() => bajarHasta('confirmar')}
              />
            </View>

            {errorFirebase ? (
              <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
                <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
                <Text style={styles.errorGeneralTexto}>{errorFirebase}</Text>
              </View>
            ) : null}

            <Boton
              variant="primario"
              onPress={handleSignUp}
              deshabilitado={!esValido}
              cargando={cargando}
              accessibilityLabel="Crear cuenta"
              style={styles.botonPrincipal}
            >
              <BotonIcono name="user-plus" />
              <BotonTexto>{cargando ? 'Creando cuenta…' : 'Crear cuenta'}</BotonTexto>
            </Boton>
            {!esValido ? <Text style={styles.ayudaBoton}>Completá todos los campos para crear tu cuenta.</Text> : null}

            <View style={styles.divisor}>
              <View style={styles.divisorLinea} />
              <Text style={styles.divisorTexto}>o</Text>
              <View style={styles.divisorLinea} />
            </View>

            <Pressable
              style={({ pressed }) => [styles.loginButton, pressed && styles.presionado]}
              onPress={() => navigation.popTo('Acceso')}
              disabled={cargando}
              accessibilityRole="button"
              accessibilityLabel="Ir a iniciar sesión"
            >
              <Text style={styles.loginText}>
                ¿Ya tenés cuenta? <Text style={styles.loginTextBold}>Iniciá sesión</Text>
              </Text>
            </Pressable>
          </View>
        </EntradaAnimada>
      </ScrollView>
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
  fila: { width: '100%' },
  sugerencia: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, minHeight: 36,
    paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primarySoft,
  },
  sugerenciaTexto: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textDark },
  sugerenciaCorreo: { fontFamily: fonts.bold, color: contraste.acentoClaro },
  requisitos: { marginTop: 10, gap: 6 },
  requisito: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  requisitoTexto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  requisitoOk: { color: contraste.acentoPositivo, fontFamily: fonts.medium },
  errorGeneral: {
    flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%',
    backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12, marginTop: 8, marginBottom: 4,
  },
  errorGeneralTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg, lineHeight: 18 },
  botonPrincipal: { marginTop: 14 },
  ayudaBoton: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginBottom: 6 },
  divisorLinea: { flex: 1, height: 1, backgroundColor: colors.borderLight },
  divisorTexto: { fontFamily: fonts.medium, fontSize: 12, color: colors.textLight, textTransform: 'uppercase' },
  loginButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  loginText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },
  loginTextBold: { fontFamily: fonts.bold, color: contraste.acentoClaro },
  presionado: { opacity: 0.75 },
});
