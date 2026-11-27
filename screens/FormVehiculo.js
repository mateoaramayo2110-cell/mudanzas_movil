import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, ScrollView, Image, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import CampoTexto from '../src/components/CampoTexto';
import CampoElegir from '../src/components/CampoElegir';
import FormularioSkeleton from '../src/components/FormularioSkeleton';
import ModalOpciones from '../src/components/ModalOpciones';
import ModalConfirmar from '../src/components/ModalConfirmar';
import { useFormulario } from '../src/validation/useFormulario';
import { validarVehiculo, normalizarPatente, TIPOS_VEHICULO, ESTADOS_VEHICULO } from '../src/validation/reglas';
import { M, mensajeErrorFirestore } from '../src/validation/mensajes';
import { armarVehiculo, vehiculoAFormulario, mismosDatos } from '../src/utils/vehiculos';
import { crearVehiculo, actualizarVehiculo, obtenerVehiculo } from '../src/services/vehiculos';
import { elegirFoto } from '../src/services/fotos';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';

const VACIO = {
  patente: '', marcaModelo: '', tipo: '', estado: 'Disponible',
  capacidadKg: '', capacidadM3: '', anio: '', kilometraje: '', observaciones: '', foto: null,
};

// La validación usa el año actual (se acepta hasta el año que viene)
const validar = (v) => validarVehiculo(v, { anioActual: new Date().getFullYear() });

// Formulario para agregar (C) y modificar (U) un vehículo
export default function FormVehiculo({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const patenteEditar = route.params?.patente; // si viene, estamos editando
  const editando = !!patenteEditar;

  const { valores, errores, estado, esValido, cambiar, tocar, enviar, reiniciar } = useFormulario(VACIO, validar);
  const [inicial, setInicial] = useState(VACIO); // para saber si hay cambios sin guardar
  const [cargando, setCargando] = useState(editando); // al editar, primero traemos los datos
  const [guardando, setGuardando] = useState(false);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null); // al editar: no se pudo traer el vehículo
  const [errorPatente, setErrorPatente] = useState(null); // "ya existe" (lo dice Firestore al guardar)
  const [errorFoto, setErrorFoto] = useState(null);
  const [modal, setModal] = useState(null); // 'foto' | 'tipo' | 'estado' | null
  const [salidaPendiente, setSalidaPendiente] = useState(null); // la salida que frenamos para preguntar
  const saliendo = useRef(false); // true cuando ya guardamos: ahí no preguntamos nada al salir

  const marcaRef = useRef(null);
  const m3Ref = useRef(null);
  const anioRef = useRef(null);
  const kmRef = useRef(null);
  const obsRef = useRef(null);

  // Al editar: traemos el vehículo de Firestore y llenamos el formulario
  useEffect(() => {
    if (!editando) return;
    let activo = true;
    obtenerVehiculo(patenteEditar)
      .then((v) => {
        if (!activo) return;
        if (!v) { setErrorCarga('No encontramos ese vehículo. Puede que lo hayan borrado.'); return; }
        const datos = vehiculoAFormulario(v);
        reiniciar(datos);
        setInicial(datos);
      })
      .catch((e) => {
        if (activo) setErrorCarga(mensajeErrorFirestore(e.code));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => { activo = false; };
  }, [patenteEditar, editando]);

  const hayCambios = !mismosDatos(valores, inicial);

  // Si querés salir con cambios sin guardar, frenamos y preguntamos con un modal
  useEffect(() => {
    return navigation.addListener('beforeRemove', (e) => {
      if (saliendo.current || !hayCambios) return; // nada que perder: sale normal
      e.preventDefault();
      setSalidaPendiente(e.data.action);
    });
  }, [navigation, hayCambios]);

  const elegirOpcionFoto = async (opcion) => {
    setModal(null);
    setErrorFoto(null);
    if (opcion === 'quitar') { cambiar('foto', null); return; }
    setProcesandoFoto(true);
    try {
      const foto = await elegirFoto(opcion); // 'camara' o 'galeria'
      if (foto) cambiar('foto', foto);
    } catch (e) {
      setErrorFoto(e.code === 'sin-permiso' ? M.fotoSinPermiso : e.code === 'foto-grande' ? M.fotoGrande : M.servicioCaido);
    } finally {
      setProcesandoFoto(false);
    }
  };

  const guardar = async () => {
    if (guardando || procesandoFoto) return;
    setErrorGeneral(null);
    if (!enviar() || errorPatente) return; // marca los errores y no guarda

    setGuardando(true);
    const vehiculo = armarVehiculo(valores);
    try {
      if (editando) await actualizarVehiculo(patenteEditar, vehiculo);
      else await crearVehiculo(vehiculo);
      saliendo.current = true;
      // popTo vuelve al panel con la pestaña Vehículos activa (navigate abriría otra pantalla encima)
      navigation.popTo('Inicio', {
        pestana: 'Vehiculos',
        aviso: editando ? 'Cambios guardados' : 'Vehículo guardado',
      });
    } catch (e) {
      // El formulario no se borra: corregís y probás de nuevo
      if (e.code === 'patente-repetida') setErrorPatente(M.patenteRepetida(vehiculo.patente));
      else if (e.code === 'sin-respuesta') {
        // Sin internet: Firestore ya guardó el cambio en el celular y lo sube solo cuando vuelva la conexión
        saliendo.current = true;
        navigation.popTo('Inicio', { pestana: 'Vehiculos', aviso: M.sinRespuesta });
        return;
      }
      else setErrorGeneral(mensajeErrorFirestore(e.code));
      setGuardando(false);
    }
  };

  // El estado "Fuera de Servicio" no se elige acá (para eso está "Dar de baja").
  // Si lo estás editando y ya estaba de baja, igual lo mostramos para no perderlo.
  const opcionesEstado = useMemo(
    () => ESTADOS_VEHICULO
      .filter((e) => e !== 'Fuera de Servicio' || inicial.estado === 'Fuera de Servicio')
      .map((e) => ({ valor: e, texto: e })),
    [inicial.estado],
  );

  const opcionesTipo = useMemo(
    () => TIPOS_VEHICULO.map((t) => ({ valor: t, texto: t, icono: 'truck' })),
    [],
  );

  if (cargando) {
    return <FormularioSkeleton />;
  }

  // Si no pudimos traer el vehículo, no mostramos un formulario vacío: avisamos y ofrecemos volver
  if (errorCarga) {
    return (
      <View style={[styles.centro, styles.contenido]}>
        <View style={styles.wrapper}>
          <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
            <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
            <Text style={styles.errorGeneralTexto}>{errorCarga}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.boton, styles.botonVolver, pressed && styles.presionado]}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
          >
            <Text style={styles.botonTexto}>Volver a la lista</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[styles.contenido, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.wrapper}>
          {/* La foto: al tocar se abre un modal para sacarla, elegirla de la galería o quitarla */}
          <Pressable
            style={({ pressed }) => [styles.cuadroFoto, pressed && !procesandoFoto && styles.presionado]}
            onPress={() => setModal('foto')}
            disabled={procesandoFoto}
            accessibilityRole="button"
            accessibilityLabel={valores.foto ? 'Cambiar foto del vehículo' : 'Agregar foto del vehículo'}
            accessibilityState={{ busy: procesandoFoto }}
          >
            {valores.foto ? (
              <>
                <Image
                  source={{ uri: valores.foto }}
                  style={styles.foto}
                  accessibilityLabel="Foto actual del vehículo"
                />
                <View style={styles.badgeFoto}>
                  <FontAwesome name="camera" size={12} color={contraste.sobrePrimary} />
                  <Text style={styles.badgeFotoTexto}>Cambiar foto</Text>
                </View>
              </>
            ) : (
              <View style={styles.sinFoto}>
                <FontAwesome name="camera" size={32} color={contraste.acentoClaro} />
                <Text style={styles.sinFotoTexto}>Agregar foto</Text>
                <Text style={styles.opcional}>(opcional)</Text>
              </View>
            )}
            {procesandoFoto ? (
              <View style={styles.overlayFoto}>
                <ActivityIndicator size="large" color={colors.textWhite} />
                <Text style={styles.overlayFotoTexto}>Procesando foto…</Text>
              </View>
            ) : null}
          </Pressable>
          {errorFoto ? (
            <View style={styles.filaError} accessibilityLiveRegion="polite">
              <FontAwesome name="exclamation-circle" size={14} color={colors.danger} />
              <Text style={styles.textoError}>{errorFoto}</Text>
            </View>
          ) : null}

          <View style={styles.tarjeta}>
            <CampoTexto
              etiqueta="Patente" icono="id-card-o" placeholder="AB123CD o ABC123"
              valor={valores.patente}
              onChangeText={(v) => { cambiar('patente', normalizarPatente(v)); setErrorPatente(null); }}
              onBlur={() => tocar('patente')}
              error={errorPatente || errores.patente}
              estado={errorPatente ? 'error' : estado('patente')}
              editable={!editando}
              requerido
              nota={editando ? 'La patente no se puede cambiar' : null}
              autoCapitalize="characters" autoCorrect={false} maxLength={9}
              returnKeyType="next" onSubmitEditing={() => marcaRef.current?.focus()}
            />
            <CampoTexto
              ref={marcaRef}
              etiqueta="Marca y modelo" icono="car" placeholder="Ford Transit"
              nota="Letras, números, espacios, - . / y ( ). Ej.: Ford F-150, Hilux 2.8"
              valor={valores.marcaModelo} onChangeText={(v) => cambiar('marcaModelo', v)} onBlur={() => tocar('marcaModelo')}
              error={errores.marcaModelo} estado={estado('marcaModelo')} maxLength={100}
              requerido
              returnKeyType="next" onSubmitEditing={() => setModal('tipo')}
            />
            <CampoElegir
              etiqueta="Tipo de vehículo" icono="truck" placeholder="Elegí el tipo"
              valor={valores.tipo} error={errores.tipo} estado={estado('tipo')}
              requerido
              onPress={() => setModal('tipo')}
            />
            <CampoElegir
              etiqueta="Estado" icono="info-circle" placeholder="Elegí el estado"
              valor={valores.estado} error={errores.estado} estado={estado('estado')}
              requerido
              onPress={() => setModal('estado')}
            />

            <View style={styles.fila}>
              <CampoTexto
                style={styles.mitad} etiqueta="Capacidad (kg)" placeholder="1.500"
                valor={valores.capacidadKg} onChangeText={(v) => cambiar('capacidadKg', v)} onBlur={() => tocar('capacidadKg')}
                error={errores.capacidadKg} estado={estado('capacidadKg')} keyboardType="number-pad"
                requerido
                returnKeyType="next" onSubmitEditing={() => m3Ref.current?.focus()}
              />
              <CampoTexto
                ref={m3Ref}
                style={styles.mitad} etiqueta="Volumen (m³)" placeholder="12,5"
                valor={valores.capacidadM3} onChangeText={(v) => cambiar('capacidadM3', v)} onBlur={() => tocar('capacidadM3')}
                error={errores.capacidadM3} estado={estado('capacidadM3')} keyboardType="decimal-pad"
                requerido
                returnKeyType="next" onSubmitEditing={() => anioRef.current?.focus()}
              />
            </View>
            <View style={styles.fila}>
              <CampoTexto
                ref={anioRef}
                style={styles.mitad} etiqueta="Año" placeholder="2020" nota="Opcional"
                valor={valores.anio} onChangeText={(v) => cambiar('anio', v)} onBlur={() => tocar('anio')}
                error={errores.anio} estado={estado('anio')} keyboardType="number-pad" maxLength={4}
                returnKeyType="next" onSubmitEditing={() => kmRef.current?.focus()}
              />
              <CampoTexto
                ref={kmRef}
                style={styles.mitad} etiqueta="Kilometraje" placeholder="85.000" nota="Opcional"
                valor={valores.kilometraje} onChangeText={(v) => cambiar('kilometraje', v)} onBlur={() => tocar('kilometraje')}
                error={errores.kilometraje} estado={estado('kilometraje')} keyboardType="number-pad"
                returnKeyType="next" onSubmitEditing={() => obsRef.current?.focus()}
              />
            </View>
            <CampoTexto
              ref={obsRef}
              etiqueta="Observaciones (opcional)" icono="sticky-note-o" placeholder="Ej.: cambio de aceite en marzo"
              valor={valores.observaciones} onChangeText={(v) => cambiar('observaciones', v)} onBlur={() => tocar('observaciones')}
              error={errores.observaciones} estado={estado('observaciones')} multiline maxLength={320}
              nota={`${valores.observaciones.trim().length}/300`}
            />

            {errorGeneral ? (
              <View style={styles.errorGeneral} accessibilityLiveRegion="polite">
                <FontAwesome name="exclamation-circle" size={16} color={colors.danger} />
                <Text style={styles.errorGeneralTexto}>{errorGeneral}</Text>
              </View>
            ) : null}

            {/* Guardar: naranja apagado hasta que todo esté bien; si lo tocás igual, marca lo que falta */}
            <Pressable
              style={({ pressed }) => [
                styles.boton,
                (!esValido || errorPatente) && styles.botonApagado,
                pressed && !guardando && styles.presionado,
              ]}
              onPress={guardar}
              disabled={guardando || procesandoFoto}
              accessibilityRole="button"
              accessibilityState={{ disabled: !esValido || !!errorPatente || guardando || procesandoFoto, busy: guardando }}
            >
              {guardando ? (
                <View style={styles.cargandoFila}>
                  <ActivityIndicator color={(!esValido || errorPatente) ? contraste.deshabilitado : contraste.sobrePrimary} />
                  <Text style={[styles.botonTexto, (!esValido || errorPatente) && styles.botonTextoApagado]}>Guardando…</Text>
                </View>
              ) : (
                <Text style={[styles.botonTexto, (!esValido || errorPatente) && styles.botonTextoApagado]}>
                  {editando ? 'Guardar cambios' : 'Guardar vehículo'}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Modales: foto, tipo y estado */}
      <ModalOpciones
        visible={modal === 'foto'}
        titulo="Foto del vehículo"
        opciones={[
          { valor: 'camara', texto: 'Sacar foto', icono: 'camera' },
          { valor: 'galeria', texto: 'Elegir de la galería', icono: 'image' },
          ...(valores.foto ? [{ valor: 'quitar', texto: 'Quitar foto', icono: 'trash' }] : []),
        ]}
        onElegir={elegirOpcionFoto}
        onCerrar={() => setModal(null)}
      />
      <ModalOpciones
        visible={modal === 'tipo'}
        titulo="Tipo de vehículo"
        opciones={opcionesTipo}
        seleccionado={valores.tipo}
        onElegir={(t) => { cambiar('tipo', t); tocar('tipo'); setModal(null); }}
        onCerrar={() => { tocar('tipo'); setModal(null); }}
      />
      <ModalOpciones
        visible={modal === 'estado'}
        titulo="Estado"
        opciones={opcionesEstado}
        seleccionado={valores.estado}
        onElegir={(e) => { cambiar('estado', e); tocar('estado'); setModal(null); }}
        onCerrar={() => { tocar('estado'); setModal(null); }}
      />

      {/* Salir sin guardar */}
      <ModalConfirmar
        visible={!!salidaPendiente}
        peligro
        titulo="¿Salir sin guardar?"
        mensaje="Vas a perder los cambios que hiciste."
        textoConfirmar="Salir"
        textoCancelar="Seguir editando"
        onConfirmar={() => {
          const accion = salidaPendiente;
          saliendo.current = true;
          setSalidaPendiente(null);
          navigation.dispatch(accion);
        }}
        onCancelar={() => setSalidaPendiente(null)}
      />
    </KeyboardAvoidingView>
  );
}

// Colores de colors.js [S1.05] y letras Poppins de fonts.js [S1.06]
const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  contenido: { padding: 16 },
  wrapper: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  cuadroFoto: {
    width: '100%', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', marginBottom: 8,
    backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed',
  },
  foto: { width: '100%', height: '100%' },
  badgeFoto: {
    position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.68)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
  },
  badgeFotoTexto: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textWhite },
  overlayFoto: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  overlayFotoTexto: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textWhite },
  sinFoto: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  sinFotoTexto: { fontFamily: fonts.bold, fontSize: 16, color: contraste.acentoClaro },
  opcional: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  tarjeta: {
    backgroundColor: colors.cardBackground, borderRadius: 20, padding: 18, marginTop: 8,
    borderWidth: 1, borderColor: colors.border,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10 },
      android: { elevation: 3 },
    }),
  },
  filaError: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 4 },
  textoError: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
  fila: { flexDirection: 'row', gap: 10 },
  mitad: { flex: 1, width: undefined },
  errorGeneral: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.dangerBg,
    borderRadius: 12, padding: 12, marginTop: 4,
  },
  errorGeneralTexto: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: contraste.sobreDangerBg },
  boton: {
    backgroundColor: colors.primary, minHeight: 52, borderRadius: 12, alignItems: 'center',
    justifyContent: 'center', marginTop: 14,
  },
  botonApagado: { backgroundColor: colors.primarySoft },
  botonVolver: { alignSelf: 'stretch' },
  cargandoFila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botonTexto: { fontFamily: fonts.bold, fontSize: 16, color: contraste.sobrePrimary },
  botonTextoApagado: { color: contraste.deshabilitado },
  presionado: { opacity: 0.85 },
});
