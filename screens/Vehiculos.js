import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, FlatList, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import CampoTexto from '../src/components/CampoTexto';
import ModalConfirmar from '../src/components/ModalConfirmar';
import TarjetaVehiculo from '../src/components/TarjetaVehiculo';
import VehiculosSkeleton from '../src/components/VehiculosSkeleton';
import { escucharVehiculos, darDeBajaVehiculo, reactivarVehiculo } from '../src/services/vehiculos';
import { filtrarVehiculos } from '../src/utils/vehiculos';
import { M, mensajeErrorFirestore } from '../src/validation/mensajes';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

// Filtros de arriba (chips). 'activos' = todos menos los dados de baja
const FILTROS = [
  { valor: 'activos', texto: 'Activos' },
  { valor: 'Disponible', texto: 'Disponible' },
  { valor: 'En Viaje', texto: 'En viaje' },
  { valor: 'En Mantenimiento', texto: 'Mantenimiento' },
  { valor: 'Fuera de Servicio', texto: 'Fuera de servicio' },
];

const extraerPatente = (v) => v.patente;

// Pantalla de la lista de vehículos (la "R" del CRUD), con baja y reactivación
export default function Vehiculos({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const [vehiculos, setVehiculos] = useState(null); // null = todavía cargando
  const [errorLista, setErrorLista] = useState(null); // si falla la escucha de Firestore
  const [errorAccion, setErrorAccion] = useState(null); // si falla una baja o reactivación
  const error = errorAccion || errorLista;
  const [texto, setTexto] = useState(''); // lo que escribís en el buscador
  const [filtro, setFiltro] = useState('activos');
  const [confirmar, setConfirmar] = useState(null); // { accion: 'baja' | 'reactivar', patente }
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState(null); // aviso verde: "Vehículo guardado", "dado de baja"…

  // Escuchamos Firestore en tiempo real: si un compañero agrega algo, aparece solo
  useEffect(() => {
    return escucharVehiculos(
      (lista) => { setVehiculos(lista); setErrorLista(null); }, // solo limpiamos el error de la escucha
      (codigo) => { setErrorLista(mensajeErrorFirestore(codigo)); setVehiculos((v) => v ?? []); },
    );
  }, []);

  // Aviso que manda el formulario al guardar
  useEffect(() => {
    if (route.params?.aviso) {
      setAviso(route.params.aviso);
      navigation.setParams({ aviso: undefined });
    }
  }, [route.params?.aviso, navigation]);

  // El aviso verde se va solo a los 3 segundos
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  const confirmarAccion = async () => {
    if (!confirmar || procesando) return;
    const { accion, patente } = confirmar;
    setProcesando(true);
    setErrorAccion(null);
    try {
      if (accion === 'baja') {
        await darDeBajaVehiculo(patente);
        setAviso(`${patente} quedó fuera de servicio`);
      } else {
        await reactivarVehiculo(patente);
        setAviso(`${patente} está disponible de nuevo`);
      }
    } catch (e) {
      // Sin internet el cambio queda en cola y se sube solo después: lo avisamos sin asustar
      if (e.code === 'sin-respuesta') setAviso(M.sinRespuesta);
      else setErrorAccion(mensajeErrorFirestore(e.code));
    } finally {
      setProcesando(false);
      setConfirmar(null);
    }
  };

  const lista = useMemo(
    () => (vehiculos ? filtrarVehiculos(vehiculos, { texto, filtro }) : []),
    [vehiculos, texto, filtro],
  );

  // Contadores por estado para orientar al usuario en cada chip
  const conteos = useMemo(() => {
    const mapa = { activos: 0, 'Disponible': 0, 'En Viaje': 0, 'En Mantenimiento': 0, 'Fuera de Servicio': 0 };
    if (!vehiculos) return mapa;
    for (const v of vehiculos) {
      if (v.estado !== 'Fuera de Servicio') mapa.activos += 1;
      if (mapa[v.estado] !== undefined) mapa[v.estado] += 1;
    }
    return mapa;
  }, [vehiculos]);

  const editarVehiculo = useCallback(
    (patente) => navigation.navigate('FormularioVehiculo', { patente }),
    [navigation],
  );

  const abrirAccionEstado = useCallback(
    (accion, patente) => setConfirmar({ accion, patente }),
    [],
  );

  const renderVehiculo = useCallback(
    ({ item }) => (
      <TarjetaVehiculo vehiculo={item} onEditar={editarVehiculo} onAccionEstado={abrirAccionEstado} />
    ),
    [editarVehiculo, abrirAccionEstado],
  );

  const hayFiltrosActivos = Boolean(texto.trim()) || filtro !== 'activos';

  return (
    <View style={styles.pantalla}>
      {/* Buscador y filtros */}
      <View style={styles.cabecera}>
        <View style={styles.contenedorCentrado}>
          <CampoTexto
            icono="search"
            placeholder="Buscar por patente o modelo"
            valor={texto}
            onChangeText={setTexto}
            limpiable
            onLimpiar={() => setTexto('')}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.buscador}
            accessibilityLabel="Buscar vehículos"
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {FILTROS.map((f) => {
              const activo = filtro === f.valor;
              const cantidad = conteos[f.valor];
              const etiqueta = vehiculos !== null ? `${f.texto} (${cantidad})` : f.texto;
              return (
                <Pressable
                  key={f.valor}
                  style={({ pressed }) => [styles.chip, activo && styles.chipActivo, pressed && styles.presionado]}
                  onPress={() => setFiltro(f.valor)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activo }}
                >
                  <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>{etiqueta}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {vehiculos !== null && vehiculos.length > 0 ? (
            <Text style={styles.resumen}>
              {lista.length === 1 ? '1 vehículo' : `${lista.length} vehículos`}
            </Text>
          ) : null}
        </View>
      </View>

      {aviso ? (
        <View style={[styles.avisoOk, styles.contenedorCentrado]} accessibilityLiveRegion="polite">
          <FontAwesome name="check-circle" size={16} color={contraste.acentoPositivo} />
          <Text style={styles.avisoOkTexto}>{aviso}</Text>
        </View>
      ) : null}
      {error ? (
        <View style={[styles.avisoError, styles.contenedorCentrado]} accessibilityLiveRegion="polite">
          <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
          <Text style={styles.avisoErrorTexto}>{error}</Text>
        </View>
      ) : null}

      {vehiculos === null ? (
        <View style={styles.contenedorCentrado}>
          <VehiculosSkeleton />
        </View>
      ) : (
        <FlatList
          data={lista}
          keyExtractor={extraerPatente}
          renderItem={renderVehiculo}
          contentContainerStyle={[styles.listaContenido, { paddingBottom: 96 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.vacio}>
              <FontAwesome name="truck" size={40} color={colors.textLight} />
              <Text style={styles.vacioTexto}>
                {vehiculos.length === 0
                  ? 'Todavía no hay vehículos. Tocá Agregar para cargar el primero'
                  : 'No hay vehículos que coincidan con tu búsqueda'}
              </Text>
              {vehiculos.length === 0 ? (
                <Pressable
                  style={({ pressed }) => [styles.botonVacio, pressed && styles.presionado]}
                  onPress={() => navigation.navigate('FormularioVehiculo')}
                  accessibilityRole="button"
                >
                  <Text style={styles.botonVacioTexto}>Agregar vehículo</Text>
                </Pressable>
              ) : hayFiltrosActivos ? (
                <Pressable
                  style={({ pressed }) => [styles.botonVacioSecundario, pressed && styles.presionado]}
                  onPress={() => { setTexto(''); setFiltro('activos'); }}
                  accessibilityRole="button"
                >
                  <Text style={styles.botonVacioSecundarioTexto}>Limpiar filtros</Text>
                </Pressable>
              ) : null}
            </View>
          }
        />
      )}

      {/* Botón flotante para agregar (respeta safe area inferior) */}
      <Pressable
        style={({ pressed }) => [styles.agregar, { bottom: 20 + insets.bottom }, pressed && styles.presionado]}
        onPress={() => navigation.navigate('FormularioVehiculo')}
        accessibilityRole="button"
        accessibilityLabel="Agregar vehículo"
      >
        <FontAwesome name="plus" size={18} color={contraste.sobrePrimary} />
        <Text style={styles.agregarTexto}>Agregar</Text>
      </Pressable>

      {/* Modal para confirmar la baja o la reactivación */}
      <ModalConfirmar
        visible={!!confirmar}
        peligro={confirmar?.accion === 'baja'}
        procesando={procesando}
        titulo={confirmar?.accion === 'baja' ? `¿Dar de baja el ${confirmar?.patente}?` : `¿Reactivar el ${confirmar?.patente}?`}
        mensaje={confirmar?.accion === 'baja'
          ? 'Va a quedar como Fuera de servicio. No se borra: lo podés reactivar después.'
          : 'Va a quedar Disponible.'}
        textoConfirmar={procesando ? 'Un momento…' : confirmar?.accion === 'baja' ? 'Dar de baja' : 'Reactivar'}
        onConfirmar={confirmarAccion}
        onCancelar={() => setConfirmar(null)}
      />
    </View>
  );
}

// Colores de colors.js [S1.05] y letras Poppins de fonts.js [S1.06]
const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  contenedorCentrado: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  cabecera: { paddingHorizontal: 16, paddingTop: 14, backgroundColor: colors.background },
  buscador: { marginBottom: 8 },
  chips: { gap: 8, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 14, minHeight: 36, borderRadius: 18, justifyContent: 'center',
    backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border,
  },
  chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTexto: { fontFamily: fonts.medium, fontSize: 13, color: colors.textDark, fontVariant: ['tabular-nums'] },
  chipTextoActivo: { color: contraste.sobrePrimary, fontFamily: fonts.bold },
  resumen: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
    fontVariant: ['tabular-nums'],
  },
  avisoOk: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 8,
    backgroundColor: colors.successBg, borderRadius: 12, padding: 12,
  },
  avisoOkTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.acentoPositivo },
  avisoError: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 8,
    backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12,
  },
  avisoErrorTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg },
  listaContenido: {
    paddingHorizontal: 16,
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  vacio: { alignItems: 'center', marginTop: 48, paddingHorizontal: 30, gap: 12 },
  vacioTexto: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  botonVacio: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    minHeight: 46,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 4,
  },
  botonVacioTexto: { fontFamily: fonts.bold, fontSize: 14, color: contraste.sobrePrimary },
  botonVacioSecundario: {
    borderWidth: 1.5,
    borderColor: contraste.acentoClaro,
    paddingHorizontal: 20,
    minHeight: 46,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 4,
  },
  botonVacioSecundarioTexto: { fontFamily: fonts.bold, fontSize: 14, color: contraste.acentoClaro },
  agregar: {
    position: 'absolute', right: 20, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.primary, paddingHorizontal: 22, minHeight: 54, borderRadius: 27,
    ...Platform.select({
      ios: { shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6 },
      android: { elevation: 6 },
    }),
  },
  agregarTexto: { fontFamily: fonts.bold, fontSize: 16, color: contraste.sobrePrimary },
  presionado: { opacity: 0.85 },
});
