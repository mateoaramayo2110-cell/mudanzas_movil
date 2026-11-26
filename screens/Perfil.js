import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesome } from '@expo/vector-icons';
import Avatar from '../src/components/Avatar';
import Boton, { BotonIcono, BotonTexto } from '../src/components/Boton';
import CampoTexto from '../src/components/CampoTexto';
import EntradaAnimada from '../src/components/EntradaAnimada';
import PerfilSkeleton from '../src/components/PerfilSkeleton';
import ModalConfirmar from '../src/components/ModalConfirmar';
import ModalOpciones from '../src/components/ModalOpciones';
import { useAuth } from '../src/auth/AuthContext';
import { useMenu } from '../src/navigation/ContextoMenu';
import { useFormulario } from '../src/validation/useFormulario';
import { validarPerfil } from '../src/validation/reglas';
import { M } from '../src/validation/mensajes';
import { obtenerPerfilLocal, guardarPerfilCompleto } from '../src/services/perfil';
import { elegirFoto } from '../src/services/fotos';
import { mismosDatos } from '../src/utils/vehiculos';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const VACIO = {
  nombre: '', apellido: '', telefono: '', ciudad: '', puesto: '', fotoPerfil: null,
};

const OPCIONES_FOTO = [
  { valor: 'camara', texto: 'Sacar foto', icono: 'camera' },
  { valor: 'galeria', texto: 'Elegir de la galería', icono: 'image' },
  { valor: 'quitar', texto: 'Quitar foto', icono: 'trash' },
];

// Mi Perfil: edita los datos guardados en el celular y sincroniza nombre/apellido con Firebase Auth.
export default function Perfil({ navigation }) {
  const { usuario } = useAuth();
  const { irA, registrarBloqueo } = useMenu();
  const { valores, errores, estado, esValido, cambiar, tocar, enviar, reiniciar } = useFormulario(VACIO, validarPerfil);
  const [inicial, setInicial] = useState(null); // null = cargando el perfil del dispositivo
  const [modalFoto, setModalFoto] = useState(false);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFoto, setErrorFoto] = useState(null);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [salidaPendiente, setSalidaPendiente] = useState(null);
  const saliendo = useRef(false);
  const salidaPendienteRef = useRef(null);

  // Cargamos el perfil cada vez que entramos: así la foto y el nombre del inicio siempre coinciden.
  // reiniciar se deja fuera de las dependencias a propósito: no es estable y traerlo acá
  // haría que el efecto se repita al cada cambio del formulario.
  useFocusEffect(useCallback(() => {
    let activo = true;
    obtenerPerfilLocal(usuario).then((datos) => {
      if (activo && !saliendo.current) {
        reiniciar(datos);
        setInicial(datos);
      }
    });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario]));

  const hayCambios = inicial ? !mismosDatos(valores, inicial) : false;
  const bloqueado = !esValido || procesandoFoto;

  useEffect(() => navigation.addListener('beforeRemove', (e) => {
    if (saliendo.current || !hayCambios) return;
    e.preventDefault();
    salidaPendienteRef.current = e.data.action;
    setSalidaPendiente(e.data.action);
  }), [navigation, hayCambios]);

  const opcionesFoto = useMemo(
    () => OPCIONES_FOTO.filter((op) => op.valor !== 'quitar' || Boolean(valores.fotoPerfil)),
    [valores.fotoPerfil],
  );

  const elegirOpcionFoto = async (opcion) => {
    setModalFoto(false);
    setErrorFoto(null);
    if (opcion === 'quitar') {
      cambiar('fotoPerfil', null);
      return;
    }
    setProcesandoFoto(true);
    try {
      // Mismo servicio que usa el formulario de vehículos, pero con recorte 1:1 para el avatar.
      const foto = await elegirFoto(opcion, { aspect: [1, 1], ancho: 480, compresion: 0.7 });
      if (foto) cambiar('fotoPerfil', foto);
    } catch (e) {
      setErrorFoto(
        e.code === 'sin-permiso' ? M.fotoSinPermiso
          : e.code === 'foto-grande' ? M.fotoGrande
            : M.servicioCaido,
      );
    } finally {
      setProcesandoFoto(false);
    }
  };

  const guardar = async () => {
    if (guardando || procesandoFoto) return;
    setErrorGeneral(null);
    if (!enviar()) return;
    setGuardando(true);
    try {
      const guardado = await guardarPerfilCompleto(usuario, valores);
      saliendo.current = true;
      reiniciar(guardado);
      setInicial(guardado);
      irA('Inicio', { aviso: 'Perfil guardado', forzar: true });
    } catch (e) {
      setErrorGeneral(e.code === 'sin-respuesta' ? M.sinRespuesta : M.servicioCaido);
      setGuardando(false);
    }
  };

  const descartarCambios = useCallback(() => {
    saliendo.current = true;
    const accion = salidaPendienteRef.current;
    salidaPendienteRef.current = null;
    setSalidaPendiente(null);
    if (accion) navigation.dispatch(accion);
  }, [navigation]);

  // El menú inferior no saca la pantalla del stack, así que le avisamos acá
  // cuando hay cambios sin guardar para que pueda pedir confirmación.
  // La referencia se actualiza en cada render sin disparar un nuevo efecto:
  // el efecto solo se limpia al salir de Perfil.
  useEffect(() => {
    registrarBloqueo.current?.({ hayCambios: false, descartar: descartarCambios });
    return () => registrarBloqueo.current?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!inicial) {
    return <PerfilSkeleton />;
  }

  const nombreCompleto = `${valores.nombre} ${valores.apellido}`.trim() || 'Tu perfil';

  return (
    <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <EntradaAnimada delay={0} style={styles.fotoBloque}>
          <Pressable
            style={({ pressed }) => [styles.fotoBoton, pressed && !procesandoFoto && styles.presionado]}
            onPress={() => setModalFoto(true)}
            disabled={procesandoFoto}
            accessibilityRole="button"
            accessibilityLabel={valores.fotoPerfil ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}
            accessibilityState={{ busy: procesandoFoto }}
          >
            <Avatar uri={valores.fotoPerfil} nombre={nombreCompleto} tamano={104} />
            <View style={styles.badgeCamara} accessible={false}>
              <FontAwesome name="camera" size={13} color={contraste.sobrePrimary} />
            </View>
            {procesandoFoto ? (
              <View style={styles.overlayFoto}>
                <ActivityIndicator size="small" color={contraste.sobreDanger} />
                <Text style={styles.overlayFotoTexto}>Procesando foto…</Text>
              </View>
            ) : null}
          </Pressable>
          <Text style={styles.fotoTitulo} accessibilityRole="header">Tu foto</Text>
          <Text style={styles.fotoNota}>Aparece en el inicio y en tu perfil.</Text>
        </EntradaAnimada>

        {errorFoto ? (
          <View style={styles.avisoError} accessibilityLiveRegion="polite">
            <FontAwesome name="exclamation-circle" size={15} color={colors.danger} />
            <Text style={styles.avisoErrorTexto}>{errorFoto}</Text>
          </View>
        ) : null}

        <EntradaAnimada delay={60} style={styles.tarjeta}>
          <Text style={styles.tituloSeccion} accessibilityRole="header">Datos personales</Text>
          <CampoTexto
            etiqueta="Nombre" icono="user-o" placeholder="María"
            valor={valores.nombre} onChangeText={(v) => cambiar('nombre', v)} onBlur={() => tocar('nombre')}
            error={errores.nombre} estado={estado('nombre')} maxLength={50}
            autoCapitalize="words" returnKeyType="next"
          />
          <CampoTexto
            etiqueta="Apellido" icono="user" placeholder="González"
            valor={valores.apellido} onChangeText={(v) => cambiar('apellido', v)} onBlur={() => tocar('apellido')}
            error={errores.apellido} estado={estado('apellido')} maxLength={80}
            autoCapitalize="words" returnKeyType="next"
          />
          <CampoTexto
            etiqueta="Teléfono" icono="phone" placeholder="3871234567"
            valor={valores.telefono} onChangeText={(v) => cambiar('telefono', v)} onBlur={() => tocar('telefono')}
            error={errores.telefono} estado={estado('telefono')} maxLength={13}
            keyboardType="phone-pad" returnKeyType="next"
          />
          <CampoTexto
            etiqueta="Ciudad" icono="map-marker" placeholder="Salta Capital"
            valor={valores.ciudad} onChangeText={(v) => cambiar('ciudad', v)} onBlur={() => tocar('ciudad')}
            error={errores.ciudad} estado={estado('ciudad')} maxLength={60}
            autoCapitalize="words" returnKeyType="next"
          />
          <CampoTexto
            etiqueta="Puesto" icono="briefcase" placeholder="Operador de Flota"
            valor={valores.puesto} onChangeText={(v) => cambiar('puesto', v)} onBlur={() => tocar('puesto')}
            error={errores.puesto} estado={estado('puesto')} maxLength={60}
            autoCapitalize="sentences" returnKeyType="done"
          />
        </EntradaAnimada>

        <EntradaAnimada delay={120} style={styles.tarjeta}>
          <Text style={styles.tituloSeccion} accessibilityRole="header">Cuenta</Text>
          <CampoTexto
            etiqueta="Correo" icono="envelope-o" valor={usuario?.email || ''}
            editable={false} accessibilityLabel="Correo de la cuenta"
          />
          <View style={styles.filaVerificado}>
            <FontAwesome
              name={usuario?.emailVerified ? 'check-circle' : 'clock-o'}
              size={15}
              color={usuario?.emailVerified ? contraste.acentoPositivo : colors.textMuted}
            />
            <Text style={styles.textoVerificado}>
              {usuario?.emailVerified ? 'Correo verificado' : 'Correo pendiente de verificación'}
            </Text>
          </View>
        </EntradaAnimada>

        <EntradaAnimada delay={180} style={styles.guardarBloque}>
          <Boton
            variant="primario"
            onPress={guardar}
            deshabilitado={bloqueado}
            cargando={guardando}
            accessibilityLabel="Guardar cambios"
          >
            <BotonIcono name="check" />
            <BotonTexto>{guardando ? 'Guardando…' : 'Guardar cambios'}</BotonTexto>
          </Boton>
          {!esValido ? (
            <Text style={styles.ayudaGuardar}>Completá los datos marcados para guardar.</Text>
          ) : null}
          {errorGeneral ? (
            <View style={styles.avisoError} accessibilityLiveRegion="polite">
              <FontAwesome name="exclamation-circle" size={15} color={colors.danger} />
              <Text style={styles.avisoErrorTexto}>{errorGeneral}</Text>
            </View>
          ) : null}
        </EntradaAnimada>
      </ScrollView>

      <ModalOpciones
        visible={modalFoto}
        titulo="Foto de perfil"
        opciones={opcionesFoto}
        onElegir={elegirOpcionFoto}
        onCerrar={() => setModalFoto(false)}
      />
      <ModalConfirmar
        visible={Boolean(salidaPendiente)}
        titulo="¿Salir sin guardar?"
        mensaje="Los cambios que no guardaste se van a perder."
        textoConfirmar="Salir sin guardar"
        peligro
        onConfirmar={descartarCambios}
        onCancelar={() => setSalidaPendiente(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  contenido: { padding: 20, paddingBottom: 40 },
  fotoBloque: { alignItems: 'center', marginBottom: 20 },
  fotoBoton: { position: 'relative', width: 104, height: 104 },
  badgeCamara: {
    position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.cardBackground,
    alignItems: 'center', justifyContent: 'center',
  },
  overlayFoto: {
    ...StyleSheet.absoluteFillObject, borderRadius: 52, backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  overlayFotoTexto: { fontFamily: fonts.medium, fontSize: 11, color: colors.textWhite },
  fotoTitulo: { fontFamily: fonts.bold, fontSize: 18, color: colors.textDark, marginTop: 12 },
  fotoNota: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 18, borderWidth: 1, borderColor: colors.borderLight,
    padding: 18, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  tituloSeccion: { fontFamily: fonts.bold, fontSize: 16, color: colors.textDark, marginBottom: 14 },
  filaVerificado: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textoVerificado: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  guardarBloque: { marginTop: 4 },
  ayudaGuardar: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 8,
  },
  avisoError: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginTop: 12,
    backgroundColor: colors.dangerBg, borderRadius: 12,
  },
  avisoErrorTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg },
  presionado: { opacity: 0.82 },
});
