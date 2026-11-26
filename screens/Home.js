import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, Image, ScrollView, Platform,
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
import ModalConfirmar from '../src/components/ModalConfirmar';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const PERFIL_VACIO = {
  nombre: '', apellido: '', telefono: '', ciudad: '', puesto: '', fotoPerfil: null,
};

const PlatformShadow = Platform.select({
  ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 8 },
  android: { elevation: 3 },
});

const ETIQUETA_ESTADO = {
  'Disponible': 'Disponible',
  'En Viaje': 'En viaje',
  'En Mantenimiento': 'Mantenimiento',
  'Fuera de Servicio': 'Fuera de servicio',
};

// Estilos de estado precalculados: la lista del inicio se dibuja seguido y no conviene crear objetos en cada render.
const CHIPS_ESTADO = {
  'Disponible': { fondo: { backgroundColor: colors.successBg }, texto: { color: contraste.acentoPositivo } },
  'En Viaje': { fondo: { backgroundColor: colors.primarySoft }, texto: { color: contraste.acentoClaro } },
  'En Mantenimiento': { fondo: { backgroundColor: colors.warning }, texto: { color: colors.textDark } },
  'Fuera de Servicio': { fondo: { backgroundColor: colors.dangerBg }, texto: { color: contraste.sobreDangerBg } },
};
const CHIP_DEFECTO = { fondo: { backgroundColor: colors.borderLight }, texto: { color: colors.textDark } };

const FRASE_CIFRA = {
  'Disponibles': 'disponibles',
  'En viaje': 'en viaje',
  'Mantenimiento': 'en mantenimiento',
};

function Cifra({ valor, etiqueta, tono }) {
  const unidad = valor === 1 ? 'vehículo' : 'vehículos';
  return (
    <View
      style={styles.cifra}
      accessible
      accessibilityLabel={`${valor} ${unidad} ${FRASE_CIFRA[etiqueta] || ''}`.trim()}
    >
      <Text style={[styles.cifraNumero, tono]}>{valor}</Text>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

function FilaVehiculo({ vehiculo, onPress }) {
  const chip = CHIPS_ESTADO[vehiculo.estado] || CHIP_DEFECTO;
  return (
    <Pressable
      style={({ pressed }) => [styles.filaVehiculo, pressed && styles.presionado]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver vehículo ${vehiculo.patente}, ${vehiculo.marcaModelo}`}
    >
      {vehiculo.foto ? (
        <Image source={{ uri: vehiculo.foto }} style={styles.miniatura} />
      ) : (
        <View style={[styles.miniatura, styles.miniaturaVacia]} accessible={false}>
          <FontAwesome name="truck" size={19} color={contraste.acentoClaro} />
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
}

export default function Home({ navigation, route }) {
  // [S2.11] La sesión viene del AuthContext, sin listeners duplicados de Firebase.
  const { usuario } = useAuth();
  const { irA } = useMenu();
  const [perfil, setPerfil] = useState(PERFIL_VACIO);
  const [flota, setFlota] = useState(null); // null = todavía cargando; [] cuando no hay vehículos
  const [errorFlota, setErrorFlota] = useState(false);
  const [aviso, setAviso] = useState(route.params?.aviso || null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [errorSalida, setErrorSalida] = useState(null);

  // Al volver de Mi Perfil, traemos de nuevo la foto y el nombre sin recargar la app.
  useFocusEffect(useCallback(() => {
    let activo = true;
    obtenerPerfilLocal(usuario).then((datos) => {
      if (activo) setPerfil(datos);
    });
    return () => { activo = false; };
  }, [usuario]));

  // Escucha en tiempo real, pero solo mientras el inicio está a la vista:
  // así no dejamos dos suscripciones abiertas cuando entrás a la lista de vehículos.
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
      await signOut(auth); // Navigation se da cuenta y vuelve al acceso.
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
        <View style={styles.franjaSuperior}>
          <View style={styles.pillLogo}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Logo de Mudanzas Salta"
            />
          </View>
          <Pressable
            style={({ pressed }) => [styles.botonAvatar, pressed && styles.presionado]}
            onPress={() => irA('Perfil')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Abrir Mi Perfil"
          >
            <Avatar uri={perfil.fotoPerfil} nombre={nombreCompleto} tamano={44} />
          </Pressable>
        </View>
        <Text style={styles.saludo} accessibilityRole="header">Hola, {nombre}.</Text>
        <Text style={styles.subtitulo}>Tu flota está a un toque de distancia.</Text>
      </View>

      <View style={styles.contenedor}>
        {cargandoFlota ? (
          <Esqueleto etiqueta="Cargando el resumen de la flota…" estilo={styles.tarjetaPulso}>
            <ResumenSkeleton />
          </Esqueleto>
        ) : (
          <EntradaAnimada delay={60} style={styles.tarjetaPulso}>
            <View style={styles.encabezadoPulso}>
              <Text style={styles.etiquetaPulso}>Pulso de la flota</Text>
              <FontAwesome name="truck" size={15} color={colors.textLight} />
            </View>
            <View style={styles.cifras}>
              <Cifra valor={resumen.disponibles} etiqueta="Disponibles" tono={styles.numeroOk} />
              <View style={styles.separadorCifras} />
              <Cifra valor={resumen.enViaje} etiqueta="En viaje" tono={styles.numeroRuta} />
              <View style={styles.separadorCifras} />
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
          <EntradaAnimada delay={100} style={styles.aviso}>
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
            <Text style={styles.tituloSeccion} accessibilityRole="header">En movimiento</Text>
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
            <Esqueleto etiqueta="Cargando la flota…">
              <FilasFlotaSkeleton />
            </Esqueleto>
          ) : resumen.enRuta.length === 0 ? (
            <View style={styles.vacio}>
              <FontAwesome name="truck" size={22} color={colors.textLight} />
              <Text style={styles.vacioTexto}>Todavía no hay vehículos. Cargá el primero para empezar.</Text>
            </View>
          ) : (
            resumen.enRuta.map((vehiculo) => (
              <FilaVehiculo
                key={vehiculo.patente}
                vehiculo={vehiculo}
                onPress={() => irA('Vehiculos')}
              />
            ))
          )}
        </EntradaAnimada>

        <EntradaAnimada delay={320} style={styles.pie}>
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
  contenido: { paddingBottom: 36 },
  contenedor: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  franja: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 54,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  franjaSuperior: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  pillLogo: {
    width: 132, height: 54, borderRadius: 14, backgroundColor: colors.cardBackground,
    padding: 6, justifyContent: 'center',
  },
  logo: { width: 118, height: 42 },
  botonAvatar: { borderRadius: 24 },
  // Texto blanco sobre la franja naranja, como en el resto de la app. Jerarquía por peso/tamaño, no por color.
  saludo: { fontFamily: fonts.bold, fontSize: 26, color: contraste.sobrePrimary, marginTop: 22 },
  subtitulo: { fontFamily: fonts.regular, fontSize: 14, color: contraste.sobrePrimary, marginTop: 4 },
  tarjetaPulso: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginTop: -34,
    ...PlatformShadow,
  },
  encabezadoPulso: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  etiquetaPulso: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textDark },
  cifras: { flexDirection: 'row', alignItems: 'center' },
  cifra: { flex: 1, alignItems: 'center', gap: 2 },
  cifraNumero: {
    fontFamily: fonts.bold, fontSize: 28, color: colors.textDark, fontVariant: ['tabular-nums'],
  },
  numeroOk: { color: contraste.acentoPositivo },
  numeroRuta: { color: contraste.acentoClaro },
  numeroMantenimiento: { color: colors.textDark },
  cifraEtiqueta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  separadorCifras: { width: 1, height: 36, backgroundColor: colors.borderLight },
  avisoFlota: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 12,
  },
  aviso: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginTop: 12,
    backgroundColor: colors.successBg, borderRadius: 12, borderWidth: 1, borderColor: contraste.acentoPositivo,
  },
  avisoTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.acentoPositivo },
  acciones: { gap: 10, marginTop: 16 },
  seccion: { marginTop: 28 },
  encabezadoSeccion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  tituloSeccion: { fontFamily: fonts.bold, fontSize: 17, color: colors.textDark },
  filaVehiculo: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66,
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  miniatura: { width: 44, height: 44, borderRadius: 10 },
  miniaturaVacia: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  filaDatos: { flex: 1, minWidth: 0, gap: 2 },
  filaPatente: { fontFamily: fonts.bold, fontSize: 15, color: colors.textDark, letterSpacing: 0.6 },
  filaModelo: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  chip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12 },
  chipTexto: { fontFamily: fonts.semiBold, fontSize: 11 },
  vacio: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  vacioTexto: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  pie: { alignItems: 'center', marginTop: 18 },
  errorSalida: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, textAlign: 'center', marginTop: 4 },
  presionado: { opacity: 0.82 },
});
