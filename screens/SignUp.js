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
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import CampoTexto from '../src/components/CampoTexto';
import { useFormulario } from '../src/validation/useFormulario';
import { validarRegistro, sugerirCorreo, requisitosClave } from '../src/validation/reglas';
import { guardarPerfilLocal } from '../src/services/perfil';
import { mensajeErrorAuth } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

// Los 5 requisitos de la clave, con el texto que ve el usuario
const REQUISITOS = [
  ['largo', '8 caracteres o más'],
  ['mayuscula', 'Una mayúscula'],
  ['minuscula', 'Una minúscula'],
  ['numero', 'Un número'],
  ['simbolo', 'Un símbolo (!, @, #…)'],
];

export default function SignUp({ navigation }) {
  // [S1.09] El formulario de registro: una cajita por campo, manejadas por useFormulario.
  // [S1.11] Las validaciones están en reglas.js (validarRegistro) y los errores salen debajo de cada campo
  const { valores, errores, estado, esValido, cambiar, tocar, enviar } = useFormulario(
    { nombre: '', apellido: '', correo: '', telefono: '', clave: '', confirmar: '' },
    validarRegistro,
  );
  const [cargando, setCargando] = useState(false); // true mientras Firebase crea la cuenta
  const [errorFirebase, setErrorFirebase] = useState(null); // error que viene de Firebase (va arriba del botón)

  // Sugerencia si el correo parece mal escrito (ej. gmial.com → gmail.com)
  const sugerencia = sugerirCorreo(valores.correo);
  const requisitos = requisitosClave(valores.clave);

  // (extra de Mateo) Arreglo del teclado en Android: cuando aparece, agrega espacio abajo para poder bajar
  const scrollViewRef = useRef(null);
  const apellidoRef = useRef(null);
  const correoRef = useRef(null);
  const telefonoRef = useRef(null);
  const claveRef = useRef(null);
  const confirmarRef = useRef(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);
  // Guardamos dónde está cada campo para bajar justo hasta él cuando lo tocás
  const posiciones = useRef({});
  const guardarY = (campo) => (e) => { posiciones.current[campo] = e.nativeEvent.layout.y; };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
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

  // Se ejecuta al tocar "Crear cuenta"
  const handleSignUp = async () => {
    if (cargando) return; // evita el doble toque
    setErrorFirebase(null);
    // Si algo está mal, enviar() marca todos los errores en rojo y cortamos acá (no se crea la cuenta)
    if (!enviar()) return;

    Keyboard.dismiss();
    setCargando(true);
    try {
      // [S1.12] Creamos la cuenta en Firebase con el correo (sin espacios) y la clave tal cual
      const { user } = await createUserWithEmailAndPassword(auth, valores.correo.trim(), valores.clave);
      try {
        // [S1.12] Guardamos "Nombre Apellido" en el displayName y el teléfono en el perfil local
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
        // Mandamos el enlace de verificación al correo. Si esto falla, se puede reenviar desde la otra pantalla
        await sendEmailVerification(user);
      } catch (e) {
        console.log('No se pudo mandar el correo de verificación:', e.code);
      }
      // No hace falta navegar: Navigation ve que hay sesión sin verificar y muestra "Verificá tu correo"
    } catch (error) {
      // [S1.13] Pasamos el código de error de Firebase a un mensaje en castellano
      console.log('Error de registro:', error.code);
      setErrorFirebase(mensajeErrorAuth(error.code));
      setCargando(false);
    }
  };

  return (
    // [S1.14] KeyboardAvoidingView: en iPhone sube la pantalla cuando aparece el teclado
    <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* [S1.14] ScrollView: deja deslizar el formulario, así el teclado no tapa los campos */}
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
        {/* [S1.09] La tarjeta blanca con el formulario de registro */}
        <View style={styles.card}>
          {/* [S1.08] El logo del camión; "contain" hace que entre entero sin deformarse ni cortarse */}
          <Image
            source={require('../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Logo de Mudanzas Salta"
          />

          <Text style={styles.title} accessibilityRole="header">Crear Cuenta</Text>
          <Text style={styles.subtitle}>Completá tus datos para sumarte a Mudanzas Salta</Text>

          {/* [S1.09] Los campos del formulario. El error de cada uno aparece debajo, en rojo */}
          <View style={styles.fila} onLayout={guardarY('nombre')}>
            <CampoTexto
              etiqueta="Nombre" icono="user" placeholder="Ej. María José"
              valor={valores.nombre} onChangeText={(v) => cambiar('nombre', v)} onBlur={() => tocar('nombre')}
              error={errores.nombre} estado={estado('nombre')}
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
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
              autoComplete="email" textContentType="emailAddress"
              returnKeyType="next" onSubmitEditing={() => telefonoRef.current?.focus()}
              onFocus={() => bajarHasta('correo')}
            >
              {/* Sugerencia: si tocás, se corrige solo */}
              {sugerencia ? (
                <TouchableOpacity
                  onPress={() => { cambiar('correo', sugerencia); tocar('correo'); }}
                  style={styles.sugerencia}
                  accessibilityRole="button"
                >
                  <FontAwesome name="lightbulb-o" size={15} color={contraste.acentoClaro} />
                  <Text style={styles.sugerenciaTexto}>
                    ¿Quisiste decir <Text style={styles.sugerenciaCorreo}>{sugerencia}</Text>?
                  </Text>
                </TouchableOpacity>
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

          {/* [S1.10] Las dos claves tienen su ojito (secure) para ver lo que escribiste */}
          <View style={styles.fila} onLayout={guardarY('clave')}>
            <CampoTexto
              ref={claveRef}
              etiqueta="Contraseña" icono="lock" placeholder="Mínimo 8 caracteres" secure
              valor={valores.clave} onChangeText={(v) => cambiar('clave', v)} onBlur={() => tocar('clave')}
              error={errores.clave} estado={estado('clave')}
              autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
              returnKeyType="next" onSubmitEditing={() => confirmarRef.current?.focus()}
              onFocus={() => bajarHasta('clave')}
            >
              {/* [S1.11] Lista de requisitos que se va tildando en verde mientras escribís */}
              {valores.clave ? (
                <View style={styles.requisitos}>
                  {REQUISITOS.map(([clave, texto]) => (
                    <View key={clave} style={styles.requisito}>
                      <FontAwesome
                        name={requisitos[clave] ? 'check-circle' : 'times-circle'} size={15}
                        color={requisitos[clave] ? contraste.acentoPositivo : estado('clave') === 'error' ? colors.danger : colors.textLight}
                      />
                      <Text style={[styles.requisitoTexto, requisitos[clave] && styles.requisitoOk]}>{texto}</Text>
                    </View>
                  ))}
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
              autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
              returnKeyType="go" onSubmitEditing={handleSignUp}
              onFocus={() => bajarHasta('confirmar')}
            />
          </View>

          {/* Errores de Firebase (ej. el correo ya está registrado): en el formulario, no en un cartel */}
          {errorFirebase ? (
            <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
              <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
              <Text style={styles.errorGeneralTexto}>{errorFirebase}</Text>
            </View>
          ) : null}

          {/* [S1.09] Botón de registrarse: naranja apagado hasta que todo esté bien. Si lo tocás igual, te marca qué falta */}
          <TouchableOpacity
            style={[styles.button, !esValido && styles.buttonApagado]}
            onPress={handleSignUp}
            activeOpacity={0.85}
            disabled={cargando}
            accessibilityRole="button"
            accessibilityState={{ disabled: !esValido || cargando, busy: cargando }}
          >
            {cargando ? (
              <View style={styles.cargando}>
                <ActivityIndicator size="small" color={!esValido ? contraste.deshabilitado : contraste.sobrePrimary} />
                <Text style={[styles.buttonText, !esValido && styles.buttonTextApagado]}>Creando cuenta…</Text>
              </View>
            ) : (
              <Text style={[styles.buttonText, !esValido && styles.buttonTextApagado]}>Crear cuenta</Text>
            )}
          </TouchableOpacity>
          {!esValido ? <Text style={styles.ayudaBoton}>Completá todos los campos para crear tu cuenta</Text> : null}

          {/* [S1.15] Enlace para volver al acceso: popTo('Acceso') vuelve a la pantalla que ya estaba (no abre otro) */}
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.popTo('Acceso')}
            activeOpacity={0.7}
            disabled={cargando}
            accessibilityRole="button"
          >
            <Text style={styles.loginText}>
              ¿Ya tenés cuenta? <Text style={styles.loginTextBold}>Iniciá sesión</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 4 },
    }),
  },
  logo: { width: 200, height: 95, marginBottom: 8 }, // [S1.08] 200 de ancho y 95 de alto
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textDark, textAlign: 'center' }, // [S1.06] Poppins negrita
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginBottom: 16, textAlign: 'center' },
  fila: { width: '100%' },
  sugerencia: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, minHeight: 32 },
  sugerenciaTexto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDark },
  sugerenciaCorreo: { fontFamily: fonts.bold, color: contraste.acentoClaro, textDecorationLine: 'underline' },
  requisitos: { marginTop: 8, gap: 4 },
  requisito: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  requisitoTexto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  requisitoOk: { color: contraste.acentoPositivo },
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
  buttonApagado: { backgroundColor: colors.primarySoft, elevation: 0, shadowOpacity: 0 }, // naranja apagado hasta que el formulario esté bien
  cargando: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Blanco sobre el naranja (preferencia visual); naranja apagado sobre fondo naranja suave cuando está deshabilitado.
  buttonText: { color: contraste.sobrePrimary, fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.5 },
  buttonTextApagado: { color: contraste.deshabilitado },
  ayudaBoton: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 6, textAlign: 'center' },
  loginButton: { marginTop: 18, minHeight: 44, justifyContent: 'center' },
  loginText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },
  loginTextBold: { fontFamily: fonts.bold, color: contraste.acentoClaro }, // [S1.05] "Iniciá sesión" en naranja oscuro
});
