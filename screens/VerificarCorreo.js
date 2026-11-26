import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, ScrollView, Image } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import { useAuth } from '../src/auth/AuthContext';
import { mensajeErrorAuth } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const ESPERA = 60; // segundos entre reenvíos, para no llenar el correo ni que Firebase nos bloquee

// Pantalla a la que llega quien creó la cuenta (o inició sesión) pero todavía no tocó el enlace del correo.
// Hasta que no verifique, no puede entrar al Inicio (lo pide la consigna).
export default function VerificarCorreo() {
  const { usuario, refrescarUsuario } = useAuth();
  const [cargando, setCargando] = useState(null); // qué botón está esperando: 'verificar' | 'reenviar' | 'salir'
  const [aviso, setAviso] = useState(null); // { tipo: 'error' | 'ok', texto }

  // Si la cuenta se acaba de crear, el correo ya salió: arrancamos con la espera puesta
  const recienCreada = Date.now() - new Date(usuario?.metadata?.creationTime || 0).getTime() < 2 * 60 * 1000;
  const [faltan, setFaltan] = useState(recienCreada ? ESPERA : 0);

  // Cuenta regresiva del botón "Reenviar"
  useEffect(() => {
    if (faltan <= 0) return;
    const t = setTimeout(() => setFaltan(faltan - 1), 1000);
    return () => clearTimeout(t);
  }, [faltan]);

  const yaVerifique = async () => {
    setCargando('verificar');
    setAviso(null);
    try {
      const ok = await refrescarUsuario();
      // Si está verificado, Navigation se entera solo y nos lleva al Inicio
      if (!ok) setAviso({ tipo: 'error', texto: 'Todavía no está verificado. Abrí el enlace del correo y probá de nuevo' });
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajeErrorAuth(e.code) });
    } finally {
      setCargando(null);
    }
  };

  const reenviar = async () => {
    setCargando('reenviar');
    setAviso(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAviso({ tipo: 'ok', texto: 'Te lo mandamos de nuevo. Revisá tu correo (y la carpeta de correo no deseado)' });
      setFaltan(ESPERA);
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajeErrorAuth(e.code) });
    } finally {
      setCargando(null);
    }
  };

  const volver = async () => {
    setCargando('salir');
    setAviso(null);
    try {
      await signOut(auth); // al cerrar sesión, Navigation vuelve solo al acceso
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajeErrorAuth(e.code) });
      setCargando(null);
    }
  };

  const ocupado = cargando !== null;

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={styles.tarjeta}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Logo de Mudanzas Salta"
        />
        <FontAwesome name="envelope-open" size={42} color={contraste.acentoClaro} style={styles.sobre} />
        <Text style={styles.titulo} accessibilityRole="header">Verificá tu correo</Text>
        <Text style={styles.texto}>
          Te mandamos un enlace a <Text style={styles.correo}>{usuario?.email}</Text>. Abrilo y después tocá
          <Text style={styles.negrita}> Ya lo verifiqué</Text>.
        </Text>
        <Text style={styles.ayuda}>Si no lo ves, buscá en la carpeta de correo no deseado.</Text>

        {/* Mensaje del resultado, en el lugar y no en un cartel que salta */}
        {aviso ? (
          <View style={[styles.aviso, aviso.tipo === 'ok' ? styles.avisoOk : styles.avisoError]} accessibilityLiveRegion="polite">
            <FontAwesome
              name={aviso.tipo === 'ok' ? 'check-circle' : 'exclamation-circle'}
              size={16}
              color={aviso.tipo === 'ok' ? contraste.acentoPositivo : colors.danger}
            />
            <Text style={[styles.avisoTexto, aviso.tipo === 'ok' ? styles.avisoTextoOk : styles.avisoTextoError]}>
              {aviso.texto}
            </Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.boton, pressed && !ocupado && styles.presionado]}
          onPress={yaVerifique}
          disabled={ocupado}
          accessibilityRole="button"
          accessibilityState={{ disabled: ocupado, busy: cargando === 'verificar' }}
        >
          {cargando === 'verificar' ? (
            <ActivityIndicator color={contraste.sobrePrimary} />
          ) : (
            <Text style={styles.botonTexto}>Ya lo verifiqué</Text>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.botonSecundario,
            (ocupado || faltan > 0) && styles.deshabilitado,
            pressed && !ocupado && faltan === 0 && styles.presionado,
          ]}
          onPress={reenviar}
          disabled={ocupado || faltan > 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: ocupado || faltan > 0, busy: cargando === 'reenviar' }}
        >
          {cargando === 'reenviar' ? (
            <ActivityIndicator color={contraste.acentoClaro} />
          ) : (
            <Text style={styles.botonSecundarioTexto}>
              {faltan > 0 ? `Reenviar en ${faltan} s` : 'Reenviar el correo'}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.link, pressed && !ocupado && styles.presionado]}
          onPress={volver}
          disabled={ocupado}
          accessibilityRole="button"
        >
          {cargando === 'salir' ? (
            <ActivityIndicator color={contraste.acentoClaro} />
          ) : (
            <Text style={styles.linkTexto}>Volver al inicio de sesión</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.background },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 20, padding: 24, alignItems: 'center',
    width: '100%', maxWidth: 460, alignSelf: 'center',
    borderWidth: 1, borderColor: colors.border, elevation: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10,
  },
  logo: { width: 180, height: 80, marginBottom: 8 },
  sobre: { marginVertical: 8 },
  titulo: { fontFamily: fonts.bold, fontSize: 22, color: colors.textDark, marginBottom: 8 },
  texto: { fontFamily: fonts.regular, fontSize: 15, color: colors.textDark, textAlign: 'center', lineHeight: 22 },
  correo: { fontFamily: fonts.bold, color: contraste.acentoClaro },
  negrita: { fontFamily: fonts.bold },
  ayuda: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 8 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 12, marginTop: 16, width: '100%' },
  avisoOk: { backgroundColor: colors.successBg },
  avisoError: { backgroundColor: colors.dangerBg },
  avisoTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13 },
  avisoTextoOk: { color: contraste.acentoPositivo },
  avisoTextoError: { color: contraste.sobreDangerBg },
  boton: {
    backgroundColor: colors.primary, width: '100%', minHeight: 50, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginTop: 20,
  },
  botonTexto: { color: contraste.sobrePrimary, fontFamily: fonts.bold, fontSize: 16 },
  botonSecundario: {
    borderWidth: 1.5, borderColor: contraste.acentoClaro, width: '100%', minHeight: 50, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginTop: 12,
  },
  botonSecundarioTexto: { color: contraste.acentoClaro, fontFamily: fonts.bold, fontSize: 15 },
  deshabilitado: { opacity: 0.5 },
  presionado: { opacity: 0.8 },
  link: { marginTop: 16, minHeight: 48, justifyContent: 'center' },
  linkTexto: { fontFamily: fonts.semiBold, color: contraste.acentoClaro, fontSize: 14 },
});
