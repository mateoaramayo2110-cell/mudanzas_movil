import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesome } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { auth } from '../src/config/firebaseConfig';
import { useAuth } from '../src/auth/AuthContext';
import { escucharVehiculos } from '../src/services/vehiculos';
import { obtenerPerfilLocal } from '../src/services/perfil';
import { resumirFlota } from '../src/utils/resumenFlota';
import { useMenu } from '../src/navigation/ContextoMenu';
import Avatar from '../src/components/Avatar';
import Boton, { BotonIcono, BotonTexto } from '../src/components/Boton';
import EntradaAnimada from '../src/components/EntradaAnimada';
import Esqueleto from '../src/components/Esqueleto';
import { FilasFlotaSkeleton, ResumenSkeleton } from '../src/components/HomeSkeleton';
import ModalConfirmar from '../src/components/ModalConfirmar';
import useMovimientoReducido from '../src/hooks/useMovimientoReducido';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const PERFIL_VACIO = { nombre: '', apellido: '', fotoPerfil: null };

const SOMBRA = Platform.select({
  ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.09, shadowRadius: 16 },
  android: { elevation: 6 },
});

const CHIPS_ESTADO = {
  'Disponible': { fondo: { backgroundColor: colors.successBg }, texto: { color: contraste.acentoPositivo } },
  'En Viaje': { fondo: { backgroundColor: colors.primarySoft }, texto: { color: contraste.acentoClaro } },
  'En Mantenimiento': { fondo: { backgroundColor: colors.warning }, texto: { color: colors.textDark } },
  'Fuera de Servicio': { fondo: { backgroundColor: colors.dangerBg }, texto: { color: contraste.sobreDangerBg } },
};
const CHIP_DEFECTO = { fondo: { backgroundColor: colors.borderLight }, texto: { color: colors.textDark } };
const ETIQUETA_ESTADO = {
  'Disponible': 'Disponible',
  'En Viaje': 'En viaje',
  'En Mantenimiento': 'Mantenimiento',
  'Fuera de Servicio': 'Fuera de servicio',
};

function saludoPorHora() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buen día';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

// Punto "en vivo": un pulso de opacidad, nunca de tamaño. Si el usuario pide
// reducir movimiento, queda fijo en su estado final, sin animación.
function PuntoVivo() {
  const opacidad = useRef(new Animated.Value(1)).current;
  const reducirMovimiento = useMovimientoReducido();

  useEffect(() => {
    if (reducirMovimiento) {
      opacidad.setValue(1);
      return undefined;
    }
    const pulso = Animated.loop(Animated.sequence([
      Animated.timing(opacidad, { toValue: 0.3, duration: 720, useNativeDriver: true }),
      Animated.timing(opacidad, { toValue: 1, duration: 720, useNativeDriver: true }),
    ]));
    pulso.start();
    return () => pulso.stop();
  }, [opacidad, reducirMovimiento]);

  return <Animated.View style={[styles.puntoVivo, { opacity: opacidad }]} />;
}

const Cifra = memo(function Cifra({ valor, etiqueta, tono }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={`${valor} vehículos ${etiqueta.toLowerCase()}`}>
      <Text style={[styles.cifraNumero, tono]}>{valor}</Text>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
    </View>
  );
});

const FilaEnRuta = memo(function FilaEnRuta({ vehiculo, onPress }) {
  const chip = CHIPS_ESTADO[vehiculo.estado] || CHIP_DEFECTO;
  return (
    <Pressable
      style={({ pressed }) => [styles.filaVehiculo, pressed && styles.presionado]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver ${vehiculo.patente}, ${vehiculo.marcaModelo}`}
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
    </Pressable>
  );
});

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
  const saludo = useMemo(saludoPorHora, []);

  useFocusEffect(useCallback(() => {
    let activo = true;
    obtenerPerfilLocal(usuario).then((datos) => {
      if (activo) setPerfil(datos);
    });
    return () => { activo = false; };
  }, [usuario]));

  // Una sola escucha mientras el inicio está a la vista: la lista no duplica listeners.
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
  const nombreCompleto = [perfil.nombre, perfil.apellido].filter(Boolean).join(' ')
    || usuario?.displayName || 'Tu perfil';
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
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.heroBrillo} accessible={false} />
        <View style={styles.heroFranja} accessible={false} />
        <View style={styles.heroSuperior}>
          <View style={styles.pillLogo}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Logo de Mudanzas Salta"
            />
          </View>
          <Pressable
            style={({ pressed }) => [styles.avatarBoton, pressed && styles.presionado]}
            onPress={() => irA('Perfil')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Abrir Mi Perfil"
          >
            <Avatar uri={perfil.fotoPerfil} nombre={nombreCompleto} tamano={42} />
          </Pressable>
        </View>
        <Text style={styles.overline}>CENTRO DE OPERACIONES · SALTA</Text>
        <Text style={styles.saludo} accessibilityRole="header">{saludo}, {nombre}.</Text>
        <Text style={styles.heroSubtitulo}>Tu flota, en un vistazo.</Text>
      </View>

      <View style={styles.contenedor}>
        {cargandoFlota ? (
          <Esqueleto etiqueta="Cargando el pulso de la flota…" estilo={styles.tarjetaPulso}>
            <ResumenSkeleton />
          </Esqueleto>
        ) : (
          <EntradaAnimada delay={40} style={styles.tarjetaPulso}>
            <View style={styles.pulsoCabecera}>
              <Text style={styles.etiquetaPulso}>Pulso de la flota</Text>
              <View style={styles.enVivo}>
                <PuntoVivo />
                <Text style={styles.enVivoTexto}>EN VIVO</Text>
              </View>
            </View>
            <View style={styles.pulsoPrincipal}>
              <Text style={styles.pulsoNumero}>{resumen.total}</Text>
              <Text style={styles.pulsoDetalle}>
                {resumen.total === 1 ? 'vehículo activo en la flota' : 'vehículos activos en la flota'}
              </Text>
            </View>
            <View style={styles.cifras}>
              <Cifra valor={resumen.disponibles} etiqueta="Disponibles" tono={styles.numeroOk} />
              <View style={styles.separador} />
              <Cifra valor={resumen.enViaje} etiqueta="En viaje" tono={styles.numeroRuta} />
              <View style={styles.separador} />
              <Cifra valor={resumen.mantenimiento} etiqueta="Mantenimiento" tono={styles.numeroMantenimiento} />
            </View>
            {errorFlota ? (
              <Text style={styles.avisoFlota} accessibilityLiveRegion="polite">
                No pudimos actualizar el resumen. Probá de nuevo en unos minutos.
              </Text>
            ) : null}
          </EntradaAnimada>
        )}

        {aviso ? (
          <EntradaAnimada delay={80} style={styles.aviso}>
            <FontAwesome name="check-circle" size={16} color={contraste.acentoPositivo} />
            <Text style={styles.avisoTexto} accessibilityLiveRegion="polite">{aviso}</Text>
          </EntradaAnimada>
        ) : null}

        <EntradaAnimada delay={120} style={styles.acciones}>
          <Pressable
            style={({ pressed }) => [styles.accion, pressed && styles.presionado]}
            onPress={() => irA('Vehiculos')}
            accessibilityRole="button"
            accessibilityLabel="Abrir la lista de vehículos"
          >
            <View style={styles.accionIcono}>
              <FontAwesome name="truck" size={20} color={contraste.acentoClaro} />
            </View>
            <Text style={styles.accionTitulo}>Flota completa</Text>
            <Text style={styles.accionDetalle}>Ver, editar y dar de baja</Text>
            <FontAwesome style={styles.accionFlecha} name="arrow-right" size={14} color={colors.textLight} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.accion, pressed && styles.presionado]}
            onPress={() => navigation.navigate('FormularioVehiculo')}
            accessibilityRole="button"
            accessibilityLabel="Agregar un vehículo nuevo"
          >
            <View style={styles.accionIcono}>
              <FontAwesome name="plus" size={20} color={contraste.acentoClaro} />
            </View>
            <Text style={styles.accionTitulo}>Nuevo vehículo</Text>
            <Text style={styles.accionDetalle}>Cargar patente y datos</Text>
            <FontAwesome style={styles.accionFlecha} name="arrow-right" size={14} color={colors.textLight} />
          </Pressable>
        </EntradaAnimada>

        <EntradaAnimada delay={170} style={styles.seccion}>
          <View style={styles.encabezadoSeccion}>
            <Text style={styles.tituloSeccion} accessibilityRole="header">En ruta</Text>
            <Boton
              variant="enlace"
              onPress={() => irA('Vehiculos')}
              hitSlop={8}
              accessibilityLabel="Ver todos los vehículos"
            >
              <BotonTexto>Ver todos</BotonTexto>
            </Boton>
          </View>
          {cargandoFlota ? (
            <Esqueleto etiqueta="Cargando los vehículos en ruta…">
              <FilasFlotaSkeleton />
            </Esqueleto>
          ) : resumen.enRuta.length === 0 ? (
            <View style={styles.vacio}>
              <FontAwesome name="route" size={22} color={colors.textLight} />
              <Text style={styles.vacioTexto}>Todavía no hay vehículos. Cargá el primero para empezar.</Text>
            </View>
          ) : (
            resumen.enRuta.map((vehiculo) => (
              <FilaEnRuta
                key={vehiculo.patente}
                vehiculo={vehiculo}
                onPress={() => irA('Vehiculos')}
              />
            ))
          )}
        </EntradaAnimada>

        <EntradaAnimada delay={220} style={styles.pie}>
          <Boton
            variant="enlacePeligro"
            onPress={() => { setErrorSalida(null); setConfirmarSalida(true); }}
            accessibilityLabel="Cerrar sesión"
          >
            <BotonIcono name="sign-out" />
            <BotonTexto>Cerrar sesión</BotonTexto>
          </Boton>
          {errorSalida ? (
            <Text style={styles.errorSalida} accessibilityLiveRegion="polite">{errorSalida}</Text>
          ) : null}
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
  contenido: { paddingBottom: 28 },
  contenedor: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },

  hero: {
    backgroundColor: colors.hero, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 66,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden',
  },
  heroBrillo: {
    position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -80, top: -110,
    backgroundColor: colors.primary, opacity: 0.22,
  },
  heroFranja: {
    position: 'absolute', width: 180, height: 180, right: 46, top: 90,
    backgroundColor: colors.primaryDark, opacity: 0.12, transform: [{ rotate: '28deg' }], borderRadius: 28,
  },
  heroSuperior: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pillLogo: {
    width: 126, height: 48, borderRadius: 14, backgroundColor: colors.cardBackground,
    padding: 6, justifyContent: 'center',
  },
  logo: { width: 112, height: 38 },
  avatarBoton: { borderRadius: 22, borderWidth: 2, borderColor: colors.primary },
  overline: {
    fontFamily: fonts.semiBold, fontSize: 10, letterSpacing: 1.4,
    color: colors.primaryLight, marginTop: 26,
  },
  saludo: { fontFamily: fonts.bold, fontSize: 28, color: colors.textWhite, marginTop: 6 },
  heroSubtitulo: { fontFamily: fonts.regular, fontSize: 14, color: colors.textWhite, opacity: 0.82, marginTop: 4 },

  tarjetaPulso: {
    backgroundColor: colors.cardBackground, borderRadius: 22, borderWidth: 1,
    borderColor: colors.border, padding: 18, marginTop: -40, ...SOMBRA,
  },
  pulsoCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etiquetaPulso: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textDark },
  enVivo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  puntoVivo: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  enVivoTexto: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: contraste.acentoPositivo },
  pulsoPrincipal: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10 },
  pulsoNumero: {
    fontFamily: fonts.bold, fontSize: 44, lineHeight: 50, color: colors.textDark, fontVariant: ['tabular-nums'],
  },
  pulsoDetalle: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  cifras: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.borderLight },
  cifra: { flex: 1, alignItems: 'center', gap: 2 },
  cifraNumero: {
    fontFamily: fonts.bold, fontSize: 24, color: colors.textDark, fontVariant: ['tabular-nums'],
  },
  cifraEtiqueta: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  separador: { width: 1, height: 32, backgroundColor: colors.borderLight },
  avisoFlota: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 12,
  },
  aviso: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginTop: 12,
    backgroundColor: colors.successBg, borderRadius: 12, borderWidth: 1, borderColor: contraste.acentoPositivo,
  },
  avisoTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.acentoPositivo },

  acciones: { flexDirection: 'row', gap: 12, marginTop: 16 },
  accion: {
    flex: 1, minWidth: 0, backgroundColor: colors.cardBackground, borderRadius: 18,
    borderWidth: 1, borderColor: colors.borderLight, padding: 14, gap: 4, ...SOMBRA,
  },
  accionIcono: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  accionTitulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.textDark },
  accionDetalle: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  accionFlecha: { position: 'absolute', right: 12, top: 16 },

  seccion: { marginTop: 30 },
  encabezadoSeccion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  tituloSeccion: { fontFamily: fonts.bold, fontSize: 17, color: colors.textDark },
  filaVehiculo: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66,
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  miniatura: { width: 44, height: 44, borderRadius: 12 },
  miniaturaVacia: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  filaDatos: { flex: 1, minWidth: 0, gap: 2 },
  filaPatente: { fontFamily: fonts.bold, fontSize: 15, color: colors.textDark, letterSpacing: 0.6 },
  filaModelo: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  chip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12 },
  chipTexto: { fontFamily: fonts.semiBold, fontSize: 11 },
  vacio: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  vacioTexto: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, lineHeight: 19 },

  pie: { alignItems: 'center', marginTop: 22 },
  errorSalida: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, textAlign: 'center', marginTop: 4 },
  presionado: { opacity: 0.82 },
});
