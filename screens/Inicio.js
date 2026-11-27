import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, Image, ScrollView, Platform, Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesome } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import { useAuth } from '../src/auth/AuthContext';
import { useMenu } from '../src/navigation/ContextoMenu';
import { escucharVehiculos } from '../src/services/vehiculos';
import { obtenerPerfilLocal } from '../src/services/perfil';
import { resumirFlota } from '../src/utils/resumenFlota';
import Avatar from '../src/components/Avatar';
import Boton, { BotonIcono, BotonTexto } from '../src/components/Boton';
import Esqueleto from '../src/components/Esqueleto';
import { FilasFlotaSkeleton, ResumenSkeleton } from '../src/components/HomeSkeleton';
import EntradaAnimada from '../src/components/EntradaAnimada';
import LogoMarca from '../src/components/LogoMarca';
import ModalConfirmar from '../src/components/ModalConfirmar';
import useMovimientoReducido from '../src/hooks/useMovimientoReducido';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const PERFIL_VACIO = {
  nombre: '', apellido: '', telefono: '', ciudad: '', puesto: '', fotoPerfil: null,
};

const sombraSuave = Platform.select({
  ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 14 },
  android: { elevation: 4 },
});

const ETIQUETA_ESTADO = {
  'Disponible': 'Disponible',
  'En Viaje': 'En viaje',
  'En Mantenimiento': 'Mantenimiento',
  'Fuera de Servicio': 'Fuera de servicio',
};

const CHIPS_ESTADO = {
  'Disponible': { fondo: { backgroundColor: colors.successBg }, texto: { color: contraste.acentoPositivo } },
  'En Viaje': { fondo: { backgroundColor: colors.primarySoft }, texto: { color: contraste.acentoClaro } },
  'En Mantenimiento': { fondo: { backgroundColor: '#FFF8E1' }, texto: { color: '#8A6500' } },
  'Fuera de Servicio': { fondo: { backgroundColor: colors.dangerBg }, texto: { color: contraste.sobreDangerBg } },
};
const CHIP_DEFECTO = { fondo: { backgroundColor: colors.borderLight }, texto: { color: colors.textDark } };

const FRASE_CIFRA = {
  'Disponibles': 'disponibles',
  'En viaje': 'en viaje',
  'Mantenimiento': 'en mantenimiento',
};

function PressableAnimado({ children, style, onPress, accessibilityRole = 'button', accessibilityLabel, hitSlop, disabled }) {
  const escala = useRef(new Animated.Value(1)).current;
  const reducirMovimiento = useMovimientoReducido();

  const alPresionar = () => {
    if (reducirMovimiento || disabled) return;
    Animated.spring(escala, { toValue: 0.985, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };

  const alSoltar = () => {
    if (reducirMovimiento || disabled) return;
    Animated.spring(escala, { toValue: 1, useNativeDriver: true, speed: 28, bounciness: 5 }).start();
  };

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onPressIn={alPresionar}
      onPressOut={alSoltar}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      disabled={disabled}
    >
      <Animated.View style={[style, { transform: [{ scale: escala }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

function Cifra({ valor, etiqueta, tono, icono }) {
  const unidad = valor === 1 ? 'vehículo' : 'vehículos';
  return (
    <View
      style={styles.cifra}
      accessible
      accessibilityLabel={`${valor} ${unidad} ${FRASE_CIFRA[etiqueta] || ''}`.trim()}
    >
      <View style={[styles.cifraIcono, tono.fondo]} accessible={false}>
        <FontAwesome name={icono} size={13} color={tono.color} />
      </View>
      <Text style={[styles.cifraNumero, { color: tono.color }]}>{valor}</Text>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

function FilaVehiculo({ vehiculo, onPress }) {
  const chip = CHIPS_ESTADO[vehiculo.estado] || CHIP_DEFECTO;
  return (
    <PressableAnimado
      style={styles.filaVehiculo}
      onPress={onPress}
      accessibilityLabel={`Ver vehículo ${vehiculo.patente}, ${vehiculo.marcaModelo}`}
    >
      {vehiculo.foto ? (
        <Image source={{ uri: vehiculo.foto }} style={styles.miniatura} />
      ) : (
        <View style={[styles.miniatura, styles.miniaturaVacia]} accessible={false}>
          <FontAwesome name="truck" size={18} color={contraste.acentoClaro} />
        </View>
      )}
      <View style={styles.filaDatos}>
        <Text style={styles.filaPatente}>{vehiculo.patente}</Text>
        <Text style={styles.filaModelo} numberOfLines={1}>{vehiculo.marcaModelo}</Text>
      </View>
      <View style={[styles.chip, chip.fondo]}>
        <Text style={[styles.chipTexto, chip.texto]}>{ETIQUETA_ESTADO[vehiculo.estado] || vehiculo.estado}</Text>
      </View>
      <FontAwesome name="chevron-right" size={12} color={colors.textLight} style={styles.filaChevron} />
    </PressableAnimado>
  );
}

export default function Inicio({ navigation, route }) {
  const { usuario } = useAuth();
  const { irA } = useMenu();
  const [perfil, setPerfil] = useState(PERFIL_VACIO);
  const [flota, setFlota] = useState(null);
  const [errorFlota, setErrorFlota] = useState(false);
  const [aviso, setAviso] = useState(route.params?.aviso || null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [errorSalida, setErrorSalida] = useState(null);

  useFocusEffect(useCallback(() => {
    let activo = true;
    obtenerPerfilLocal(usuario).then((datos) => {
      if (activo) setPerfil(datos);
    });
    return () => { activo = false; };
  }, [usuario]));

  useFocusEffect(useCallback(() => escucharVehiculos(
    (lista) => { setFlota(lista); setErrorFlota(false); },
    () => { setFlota((actual) => actual ?? []); setErrorFlota(true); },
  ), []));

  useEffect(() => {
    if (!route.params?.aviso) return;
    setAviso(route.params.aviso);
    navigation.setParams({ aviso: undefined });
  }, [route.params?.aviso, navigation]);

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), 2800);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const resumen = useMemo(() => resumirFlota(flota ?? []), [flota]);
  const nombre = perfil.nombre || String(usuario?.displayName || '').split(' ')[0] || 'operador';
  const nombreCompleto = [perfil.nombre, perfil.apellido].filter(Boolean).join(' ') || usuario?.displayName || 'Tu perfil';
  const cargandoFlota = flota === null;

  const handleLogOut = async () => {
    if (saliendo) return;
    setSaliendo(true);
    setErrorSalida(null);
    try {
      await signOut(auth);
    } catch {
      setSaliendo(false);
      setConfirmarSalida(false);
      setErrorSalida('Hubo un problema al cerrar sesión. Probá de nuevo.');
    }
  };

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.franja}>
        <View style={styles.franjaDecorA} accessible={false} />
        <View style={styles.franjaDecorB} accessible={false} />
        <EntradaAnimada delay={0}>
          <View style={styles.franjaSuperior}>
            <LogoMarca
              ancho={168}
              alto={62}
              style={styles.logoMarca}
              imagenStyle={styles.logoImagen}
            />
            <Pressable
              style={({ pressed }) => [styles.botonAvatar, pressed && styles.presionado]}
              onPress={() => irA('Perfil')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Abrir Mi Perfil"
            >
              <Avatar uri={perfil.fotoPerfil} nombre={nombreCompleto} tamano={46} estilo={styles.avatarBorde} />
            </Pressable>
          </View>
        </EntradaAnimada>
        <EntradaAnimada delay={50}>
          <Text style={styles.bienvenida}>Bienvenido</Text>
          <Text style={styles.saludo} accessibilityRole="header">Hola, {nombre}</Text>
          <Text style={styles.subtitulo}>Gestioná tu flota y mantené todo bajo control.</Text>
        </EntradaAnimada>
      </View>

      <View style={styles.contenedor}>
        {cargandoFlota ? (
          <Esqueleto etiqueta="Cargando el resumen de la flota…" estilo={styles.tarjetaPulso}>
            <ResumenSkeleton />
          </Esqueleto>
        ) : (
          <EntradaAnimada delay={90} style={styles.tarjetaPulso}>
            <View style={styles.encabezadoPulso}>
              <View>
                <Text style={styles.etiquetaPulso}>Pulso de la flota</Text>
                <Text style={styles.subEtiquetaPulso}>Resumen en tiempo real</Text>
              </View>
              <View style={styles.iconoPulso} accessible={false}>
                <FontAwesome name="dashboard" size={16} color={contraste.acentoClaro} />
              </View>
            </View>
            <View style={styles.cifras}>
              <Cifra
                valor={resumen.disponibles}
                etiqueta="Disponibles"
                icono="check-circle"
                tono={{ color: contraste.acentoPositivo, fondo: colors.successBg }}
              />
              <View style={styles.separadorCifras} />
              <Cifra
                valor={resumen.enViaje}
                etiqueta="En viaje"
                icono="road"
                tono={{ color: contraste.acentoClaro, fondo: colors.primarySoft }}
              />
              <View style={styles.separadorCifras} />
              <Cifra
                valor={resumen.mantenimiento}
                etiqueta="Mantenimiento"
                icono="wrench"
                tono={{ color: '#8A6500', fondo: '#FFF8E1' }}
              />
            </View>
            {errorFlota ? (
              <View style={styles.avisoFlotaWrap}>
                <FontAwesome name="exclamation-circle" size={13} color={colors.textMuted} />
                <Text style={styles.avisoFlota} accessibilityLiveRegion="polite">
                  No pudimos actualizar el resumen. Probá de nuevo en unos minutos.
                </Text>
              </View>
            ) : null}
          </EntradaAnimada>
        )}

        {aviso ? (
          <EntradaAnimada delay={0} style={styles.aviso}>
            <FontAwesome name="check-circle" size={16} color={contraste.acentoPositivo} />
            <Text style={styles.avisoTexto} accessibilityLiveRegion="polite">{aviso}</Text>
          </EntradaAnimada>
        ) : null}

        <EntradaAnimada delay={140} style={styles.acciones}>
          <Boton
            variant="primario"
            onPress={() => irA('Vehiculos')}
            accessibilityLabel="Gestionar flota de vehículos"
          >
            <BotonIcono name="truck" />
            <BotonTexto>Gestionar flota</BotonTexto>
          </Boton>
          <Boton
            variant="secundario"
            onPress={() => navigation.navigate('FormularioVehiculo')}
            accessibilityLabel="Agregar un vehículo nuevo"
          >
            <BotonIcono name="plus" />
            <BotonTexto>Agregar vehículo</BotonTexto>
          </Boton>
        </EntradaAnimada>

        <EntradaAnimada delay={200} style={styles.seccion}>
          <View style={styles.encabezadoSeccion}>
            <View>
              <Text style={styles.tituloSeccion} accessibilityRole="header">En movimiento</Text>
              <Text style={styles.subtituloSeccion}>Vehículos activos de tu flota</Text>
            </View>
            <Boton
              variant="enlace"
              onPress={() => irA('Vehiculos')}
              hitSlop={8}
              accessibilityLabel="Ver todos los vehículos"
            >
              <BotonTexto>Ver todos</BotonTexto>
            </Boton>
          </View>

          <View style={styles.listaCard}>
            {cargandoFlota ? (
              <Esqueleto etiqueta="Cargando la flota…">
                <FilasFlotaSkeleton />
              </Esqueleto>
            ) : resumen.enRuta.length === 0 ? (
              <View style={styles.vacio}>
                <View style={styles.vacioIcono} accessible={false}>
                  <FontAwesome name="truck" size={22} color={contraste.acentoClaro} />
                </View>
                <Text style={styles.vacioTitulo}>Sin vehículos en movimiento</Text>
                <Text style={styles.vacioTexto}>Cuando cargues vehículos, vas a ver acá los que estén activos.</Text>
              </View>
            ) : (
              resumen.enRuta.map((vehiculo, index) => (
                <EntradaAnimada key={vehiculo.patente} delay={220 + index * 50}>
                  <FilaVehiculo vehiculo={vehiculo} onPress={() => irA('Vehiculos')} />
                </EntradaAnimada>
              ))
            )}
          </View>
        </EntradaAnimada>

        <EntradaAnimada delay={320} style={styles.seccionSesion}>
          <View style={styles.sesionCard}>
            <View style={styles.sesionInfo}>
              <Text style={styles.sesionTitulo}>Sesión</Text>
              <Text style={styles.sesionTexto}>Cerrá sesión de forma segura en este dispositivo.</Text>
            </View>
            <Boton
              variant="peligro"
              onPress={() => { setErrorSalida(null); setConfirmarSalida(true); }}
              accessibilityLabel="Cerrar sesión"
              style={styles.botonSalir}
            >
              <BotonIcono name="sign-out" />
              <BotonTexto>Cerrar sesión</BotonTexto>
            </Boton>
            {errorSalida ? (
              <Text style={styles.errorSalida} accessibilityLiveRegion="polite">{errorSalida}</Text>
            ) : null}
          </View>
        </EntradaAnimada>
      </View>

      <ModalConfirmar
        visible={confirmarSalida}
        peligro
        procesando={saliendo}
        titulo="Cerrar sesión"
        mensaje="¿Seguro que querés cerrar sesión?"
        textoConfirmar={saliendo ? 'Saliendo…' : 'Salir'}
        onConfirmar={handleLogOut}
        onCancelar={() => setConfirmarSalida(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  contenido: { paddingBottom: 36 },
  contenedor: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  franja: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 64,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  franjaDecorA: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -30,
  },
  franjaDecorB: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)', bottom: 20, left: -40,
  },
  franjaSuperior: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  logoMarca: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  logoImagen: { maxWidth: '100%' },
  botonAvatar: { borderRadius: 26 },
  avatarBorde: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  bienvenida: {
    fontFamily: fonts.medium, fontSize: 13, color: 'rgba(255,255,255,0.85)',
    marginTop: 24, letterSpacing: 0.4, textTransform: 'uppercase',
  },
  saludo: { fontFamily: fonts.bold, fontSize: 30, color: contraste.sobrePrimary, marginTop: 4 },
  subtitulo: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 6, lineHeight: 20 },
  tarjetaPulso: {
    backgroundColor: colors.cardBackground,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 20,
    marginTop: -38,
    ...sombraSuave,
  },
  encabezadoPulso: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 },
  etiquetaPulso: { fontFamily: fonts.bold, fontSize: 17, color: colors.textDark },
  subEtiquetaPulso: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  iconoPulso: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  cifras: { flexDirection: 'row', alignItems: 'stretch' },
  cifra: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  cifraIcono: {
    width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  cifraNumero: { fontFamily: fonts.bold, fontSize: 28, fontVariant: ['tabular-nums'] },
  cifraEtiqueta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  separadorCifras: { width: 1, backgroundColor: colors.borderLight, marginVertical: 4 },
  avisoFlotaWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14,
    paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.borderLight,
  },
  avisoFlota: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  aviso: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginTop: 14,
    backgroundColor: colors.successBg, borderRadius: 14, borderWidth: 1, borderColor: '#BFE3D5',
  },
  avisoTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.acentoPositivo },
  acciones: { gap: 10, marginTop: 18 },
  seccion: { marginTop: 28 },
  encabezadoSeccion: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12, gap: 12 },
  tituloSeccion: { fontFamily: fonts.bold, fontSize: 18, color: colors.textDark },
  subtituloSeccion: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  listaCard: {
    backgroundColor: colors.cardBackground, borderRadius: 20, borderWidth: 1, borderColor: colors.borderLight,
    paddingHorizontal: 14, paddingVertical: 4, ...sombraSuave,
  },
  filaVehiculo: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  miniatura: { width: 46, height: 46, borderRadius: 14 },
  miniaturaVacia: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  filaDatos: { flex: 1, minWidth: 0, gap: 2 },
  filaPatente: { fontFamily: fonts.bold, fontSize: 15, color: colors.textDark, letterSpacing: 0.5 },
  filaModelo: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, maxWidth: 118 },
  chipTexto: { fontFamily: fonts.semiBold, fontSize: 11 },
  filaChevron: { marginLeft: 2 },
  vacio: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 12 },
  vacioIcono: {
    width: 56, height: 56, borderRadius: 18, backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  vacioTitulo: { fontFamily: fonts.bold, fontSize: 15, color: colors.textDark, textAlign: 'center' },
  vacioTexto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19, marginTop: 4, maxWidth: 280 },
  seccionSesion: { marginTop: 28 },
  sesionCard: {
    backgroundColor: colors.cardBackground, borderRadius: 20, borderWidth: 1, borderColor: '#F3CACA',
    padding: 18, ...sombraSuave,
  },
  sesionInfo: { marginBottom: 14 },
  sesionTitulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.textDark },
  sesionTexto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 4, lineHeight: 19 },
  botonSalir: { width: '100%' },
  errorSalida: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, textAlign: 'center', marginTop: 10 },
  presionado: { opacity: 0.82 },
});
