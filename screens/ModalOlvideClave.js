import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, Pressable, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import CampoTexto from '../src/components/CampoTexto';
import { validarCorreo } from '../src/validation/reglas';
import { M } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

// Modal de "¿Olvidaste tu contraseña?": pide el correo y Firebase manda un enlace para cambiar la clave.
// La respuesta es siempre la misma, exista o no la cuenta, así nadie puede averiguar
// qué correos están registrados (lo pide el PDF del profe).
export default function ModalOlvideClave({ visible, correoInicial = '', onCerrar }) {
  const [correo, setCorreo] = useState(correoInicial);
  const [tocado, setTocado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }
  const abiertoRef = useRef(visible);

  // Cada vez que se abre, arranca con el correo que ya escribiste en el login y resetea el estado
  useEffect(() => {
    abiertoRef.current = visible;
    if (visible) {
      setCorreo(correoInicial);
      setTocado(false);
      setCargando(false);
      setAviso(null);
    }
  }, [visible, correoInicial]);

  const error = validarCorreo(correo);
  const estado = error ? (tocado ? 'error' : 'neutro') : (String(correo || '').trim() ? 'ok' : 'neutro');

  const mandar = async () => {
    setTocado(true);
    if (error || cargando) return;
    setCargando(true);
    setAviso(null);
    try {
      await sendPasswordResetEmail(auth, correo.trim());
      if (abiertoRef.current) {
        setAviso({ tipo: 'ok', texto: 'Si el correo tiene una cuenta, te llega un enlace para cambiar la clave' });
      }
    } catch (e) {
      if (!abiertoRef.current) return;
      if (e.code === 'auth/network-request-failed') setAviso({ tipo: 'error', texto: M.sinConexion });
      else if (e.code === 'auth/too-many-requests') setAviso({ tipo: 'error', texto: M.muchosIntentos });
      // Cualquier otro error (por ejemplo, que el correo no exista) da el mismo mensaje que el éxito
      else setAviso({ tipo: 'ok', texto: 'Si el correo tiene una cuenta, te llega un enlace para cambiar la clave' });
    } finally {
      if (abiertoRef.current) setCargando(false);
    }
  };

  const cerrar = cargando ? undefined : onCerrar;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cerrar || (() => {})}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.fondo} onPress={cerrar} accessibilityViewIsModal>
          <Pressable style={styles.tarjeta} onPress={() => {}}>
            <View style={styles.encabezado}>
              <Text style={styles.titulo} accessibilityRole="header">¿Olvidaste tu contraseña?</Text>
              <Pressable
                onPress={cerrar}
                disabled={cargando}
                style={({ pressed }) => [styles.cerrar, pressed && !cargando && styles.presionado]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
              >
                <FontAwesome name="times" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            <Text style={styles.texto}>Escribí tu correo y te mandamos un enlace para crear una contraseña nueva.</Text>

            <CampoTexto
              etiqueta="Correo electrónico" icono="envelope" placeholder="usuario@dominio.com"
              valor={correo} onChangeText={(v) => setCorreo(v.toLowerCase())} onBlur={() => setTocado(true)}
              error={error} estado={estado}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
              returnKeyType="send" onSubmitEditing={mandar}
            />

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
              style={({ pressed }) => [styles.boton, error && styles.botonApagado, pressed && !cargando && styles.presionado]}
              onPress={mandar}
              disabled={cargando}
              accessibilityRole="button"
              accessibilityState={{ disabled: cargando, busy: cargando }}
            >
              {cargando ? (
                <View style={styles.filaCargando}>
                  <ActivityIndicator color={error ? contraste.deshabilitado : contraste.sobrePrimary} />
                  <Text style={[styles.botonTexto, error && styles.botonTextoApagado]}>Enviando…</Text>
                </View>
              ) : (
                <Text style={[styles.botonTexto, error && styles.botonTextoApagado]}>Enviar enlace</Text>
              )}
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.enlace, pressed && !cargando && styles.presionado]}
              onPress={cerrar}
              disabled={cargando}
              accessibilityRole="button"
            >
              <Text style={styles.enlaceTexto}>Cerrar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  tarjeta: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  encabezado: { flexDirection: 'row', alignItems: 'center' },
  titulo: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.textDark },
  cerrar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  presionado: { opacity: 0.8 },
  texto: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginBottom: 14 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 12, marginBottom: 4 },
  avisoOk: { backgroundColor: colors.successBg },
  avisoError: { backgroundColor: colors.dangerBg },
  avisoTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13 },
  avisoTextoOk: { color: contraste.acentoPositivo },
  avisoTextoError: { color: contraste.sobreDangerBg },
  boton: { backgroundColor: colors.primary, minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  botonApagado: { backgroundColor: colors.primarySoft },
  filaCargando: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  botonTexto: { color: contraste.sobrePrimary, fontFamily: fonts.bold, fontSize: 16 },
  botonTextoApagado: { color: contraste.deshabilitado },
  enlace: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  enlaceTexto: { fontFamily: fonts.semiBold, fontSize: 14, color: contraste.acentoClaro },
});
