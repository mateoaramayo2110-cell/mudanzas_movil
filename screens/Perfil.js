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

function FilaInfo({ icono, etiqueta, valor, ultima = false }) {
  const texto = String(valor || '').trim();
  return (
    <View style={[styles.filaInfo, ultima && styles.filaInfoUltima]}>
      <View style={styles.filaInfoIcono} accessible={false}>
        <FontAwesome name={icono} size={15} color={contraste.acentoClaro} />
      </View>
      <View style={styles.filaInfoCuerpo}>
        <Text style={styles.filaInfoEtiqueta}>{etiqueta}</Text>
        <Text style={[styles.filaInfoValor, !texto && styles.filaInfoVacio]}>
          {texto || 'Sin completar'}
        </Text>
      </View>
    </View>
  );
}

// Mi Perfil: muestra la información del usuario y permite editarla en un modo aparte.
export default function Perfil({ navigation }) {
  const { usuario } = useAuth();
  const { registrarBloqueo } = useMenu();
  const { valores, errores, estado, esValido, cambiar, tocar, enviar, reiniciar } = useFormulario(VACIO, validarPerfil);
  const [inicial, setInicial] = useState(null); // null = cargando el perfil del dispositivo
  const [editando, setEditando] = useState(false);
  const [modalFoto, setModalFoto] = useState(false);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFoto, setErrorFoto] = useState(null);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [aviso, setAviso] = useState(null);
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

  const hayCambios = editando && inicial ? !mismosDatos(valores, inicial) : false;
  const bloqueado = !esValido || procesandoFoto;

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), 2800);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const descartarCambios = useCallback(() => {
    saliendo.current = true;
    const accion = salidaPendienteRef.current;
    salidaPendienteRef.current = null;
    setSalidaPendiente(null);
    setEditando(false);
    setErrorFoto(null);
    setErrorGeneral(null);
    if (inicial) reiniciar(inicial);
    if (accion) navigation.dispatch(accion);
  }, [navigation, inicial, reiniciar]);

  const cancelarEdicion = useCallback(() => {
    if (hayCambios) {
      salidaPendienteRef.current = null;
      setSalidaPendiente({ tipo: 'cancelar' });
      return;
    }
    setEditando(false);
    setErrorFoto(null);
    setErrorGeneral(null);
    if (inicial) reiniciar(inicial);
  }, [hayCambios, inicial, reiniciar]);

  useEffect(() => navigation.addListener('beforeRemove', (e) => {
    if (saliendo.current || !hayCambios) return;
    e.preventDefault();
    salidaPendienteRef.current = e.data.action;
    setSalidaPendiente(e.data.action);
  }), [navigation, hayCambios]);

  // El menú inferior no saca la pantalla del stack, así que le avisamos
  // cuando hay cambios sin guardar para que pueda pedir confirmación.
  useEffect(() => {
    registrarBloqueo.current?.({ hayCambios, descartar: descartarCambios });
    return () => registrarBloqueo.current?.(null);
  }, [hayCambios, descartarCambios, registrarBloqueo]);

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
      saliendo.current = false;
      reiniciar(guardado);
      setInicial(guardado);
      setEditando(false);
      setAviso('Perfil guardado');
    } catch (e) {
      setErrorGeneral(e.code === 'sin-respuesta' ? M.sinRespuesta : M.servicioCaido);
    } finally {
      setGuardando(false);
    }
  };

  const confirmarSalida = useCallback(() => {
    const accion = salidaPendienteRef.current;
    if (accion && accion.tipo === 'cancelar') {
      salidaPendienteRef.current = null;
      setSalidaPendiente(null);
      setEditando(false);
      setErrorFoto(null);
      setErrorGeneral(null);
      if (inicial) reiniciar(inicial);
      return;
    }
    descartarCambios();
  }, [descartarCambios, inicial, reiniciar]);

  const cerrarModalSalida = useCallback(() => {
    salidaPendienteRef.current = null;
    setSalidaPendiente(null);
  }, []);

  if (!inicial) {
    return <PerfilSkeleton />;
  }

  const nombreCompleto = `${valores.nombre} ${valores.apellido}`.trim() || 'Tu perfil';
  const datosPerfil = editando ? valores : inicial;

  return (
    <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <EntradaAnimada delay={0} style={styles.fotoBloque}>
          {editando ? (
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
          ) : (
            <View style={styles.fotoBoton}>
              <Avatar uri={inicial.fotoPerfil} nombre={nombreCompleto} tamano={104} />
            </View>
          )}
          <Text style={styles.fotoTitulo} accessibilityRole="header">{nombreCompleto}</Text>
          <Text style={styles.fotoNota}>
            {editando ? 'Tocá la foto para cambiarla.' : (inicial.puesto || 'Mi perfil')}
          </Text>
        </EntradaAnimada>

        {aviso ? (
          <EntradaAnimada delay={40} style={styles.avisoOk}>
            <FontAwesome name="check-circle" size={16} color={contraste.acentoPositivo} />
            <Text style={styles.avisoOkTexto} accessibilityLiveRegion="polite">{aviso}</Text>
          </EntradaAnimada>
        ) : null}

        {errorFoto ? (
          <View style={styles.avisoError} accessibilityLiveRegion="polite">
            <FontAwesome name="exclamation-circle" size={15} color={colors.danger} />
            <Text style={styles.avisoErrorTexto}>{errorFoto}</Text>
          </View>
        ) : null}

        {editando ? (
          <>
            <EntradaAnimada delay={60} style={styles.tarjeta}>
              <Text style={styles.tituloSeccion} accessibilityRole="header">Datos personales</Text>
              <CampoTexto
                etiqueta="Nombre" icono="user-o" placeholder="María"
                valor={valores.nombre} onChangeText={(v) => cambiar('nombre', v)} onBlur={() => tocar('nombre')}
                error={errores.nombre} estado={estado('nombre')} maxLength={50}
                requerido
                autoCapitalize="words" returnKeyType="next"
              />
              <CampoTexto
                etiqueta="Apellido" icono="user" placeholder="González"
                valor={valores.apellido} onChangeText={(v) => cambiar('apellido', v)} onBlur={() => tocar('apellido')}
                error={errores.apellido} estado={estado('apellido')} maxLength={80}
                requerido
                autoCapitalize="words" returnKeyType="next"
              />
              <CampoTexto
                etiqueta="Teléfono" icono="phone" placeholder="3871234567"
                valor={valores.telefono} onChangeText={(v) => cambiar('telefono', v)} onBlur={() => tocar('telefono')}
                error={errores.telefono} estado={estado('telefono')} maxLength={13}
                requerido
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
              <Boton
                variant="secundario"
                onPress={cancelarEdicion}
                deshabilitado={guardando}
                accessibilityLabel="Cancelar edición"
                style={styles.botonSecundario}
              >
                <BotonIcono name="times" />
                <BotonTexto>Cancelar</BotonTexto>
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
          </>
        ) : (
          <>
            <EntradaAnimada delay={60} style={styles.tarjeta}>
              <Text style={styles.tituloSeccion} accessibilityRole="header">Datos personales</Text>
              <FilaInfo icono="user-o" etiqueta="Nombre" valor={datosPerfil.nombre} />
              <FilaInfo icono="user" etiqueta="Apellido" valor={datosPerfil.apellido} />
              <FilaInfo icono="phone" etiqueta="Teléfono" valor={datosPerfil.telefono} />
              <FilaInfo icono="map-marker" etiqueta="Ciudad" valor={datosPerfil.ciudad} />
              <FilaInfo icono="briefcase" etiqueta="Puesto" valor={datosPerfil.puesto} ultima />
            </EntradaAnimada>

            <EntradaAnimada delay={120} style={styles.tarjeta}>
              <Text style={styles.tituloSeccion} accessibilityRole="header">Cuenta</Text>
              <FilaInfo icono="envelope-o" etiqueta="Correo" valor={usuario?.email || ''} />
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
                onPress={() => {
                  setErrorFoto(null);
                  setErrorGeneral(null);
                  setEditando(true);
                }}
                accessibilityLabel="Editar perfil"
              >
                <BotonIcono name="pencil" />
                <BotonTexto>Editar perfil</BotonTexto>
              </Boton>
            </EntradaAnimada>
          </>
        )}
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
        titulo={salidaPendiente?.tipo === 'cancelar' ? '¿Descartar cambios?' : '¿Salir sin guardar?'}
        mensaje="Los cambios que no guardaste se van a perder."
        textoConfirmar={salidaPendiente?.tipo === 'cancelar' ? 'Descartar cambios' : 'Salir sin guardar'}
        peligro
        onConfirmar={confirmarSalida}
        onCancelar={cerrarModalSalida}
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
  fotoTitulo: { fontFamily: fonts.bold, fontSize: 20, color: colors.textDark, marginTop: 12, textAlign: 'center' },
  fotoNota: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 18, borderWidth: 1, borderColor: colors.borderLight,
    padding: 18, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  tituloSeccion: { fontFamily: fonts.bold, fontSize: 16, color: colors.textDark, marginBottom: 14 },
  filaInfo: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  filaInfoUltima: { borderBottomWidth: 0, paddingBottom: 2 },
  filaInfoIcono: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', marginTop: 1,
  },
  filaInfoCuerpo: { flex: 1, minWidth: 0 },
  filaInfoEtiqueta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, marginBottom: 2 },
  filaInfoValor: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textDark, lineHeight: 21 },
  filaInfoVacio: { fontFamily: fonts.regular, color: colors.textLight },
  filaVerificado: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  textoVerificado: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  guardarBloque: { marginTop: 4 },
  botonSecundario: { marginTop: 10 },
  ayudaGuardar: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 8,
  },
  avisoOk: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginBottom: 14,
    backgroundColor: colors.successBg, borderRadius: 12, borderWidth: 1, borderColor: contraste.acentoPositivo,
  },
  avisoOkTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.acentoPositivo },
  avisoError: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginTop: 12,
    backgroundColor: colors.dangerBg, borderRadius: 12,
  },
  avisoErrorTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg },
  presionado: { opacity: 0.82 },
});
