import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Inicio from '../screens/Inicio';
import Vehiculos from '../screens/Vehiculos';
import Perfil from '../screens/Perfil';
import EntradaAnimada from '../src/components/EntradaAnimada';
import MenuInferior, { PESTANAS } from '../src/components/MenuInferior';
import ModalConfirmar from '../src/components/ModalConfirmar';
import { ContextoMenu } from '../src/navigation/ContextoMenu';
import colors from '../src/theme/colors';

// Un único route del stack contiene las tres pestañas. Así el botón de vehículos
// no apila pantallas, el formulario vuelve siempre a la lista y el menú queda fijo.
const PANTALLAS = { Inicio, Vehiculos, Perfil };
const ORDEN_PESTANAS = PESTANAS.map((p) => p.id);

export default function PanelConMenu({ navigation, route }) {
  const parametrosEntrada = route.params;
  const [pestana, setPestana] = useState(
    PANTALLAS[parametrosEntrada?.pestana] ? parametrosEntrada.pestana : 'Inicio',
  );
  const [avisos, setAvisos] = useState(
    parametrosEntrada?.aviso && PANTALLAS[parametrosEntrada?.pestana]
      ? { [parametrosEntrada.pestana]: parametrosEntrada.aviso }
      : {},
  );
  // El bloqueo de Perfil va en un ref: si fuera estado, registrar/unregistrar
  // cambiaría el navigation que recibe Perfil y entraríamos en un bucle de renders.
  const bloqueo = useRef(null);
  const [pendiente, setPendiente] = useState(null);

  // El formulario y Mi Perfil pueden llegar con parámetros del stack real.
  useEffect(() => {
    const entrada = route.params;
    if (!entrada) return;
    const destino = PANTALLAS[entrada.pestana] ? entrada.pestana : null;
    if (destino) setPestana(destino);
    if (destino && entrada.aviso) {
      setAvisos((actuales) => ({ ...actuales, [destino]: entrada.aviso }));
    }
  }, [route.params]);

  const registrarBloqueo = useRef((datos) => { bloqueo.current = datos; });

  const aplicarDestino = useCallback((destino, opciones = {}) => {
    if (!PANTALLAS[destino]) return;
    setPestana(destino);
    if (opciones.aviso) {
      setAvisos((actuales) => ({ ...actuales, [destino]: opciones.aviso }));
    }
  }, []);

  const irA = useCallback((destino, opciones = {}) => {
    if (!PANTALLAS[destino]) return;
    // Si Perfil tiene cambios sin guardar, primero preguntamos (también cubre el back).
    if (pestana === 'Perfil' && destino !== 'Perfil' && bloqueo.current?.hayCambios && !opciones.forzar) {
      setPendiente({ destino, aviso: opciones.aviso });
      return;
    }
    aplicarDestino(destino, opciones);
  }, [aplicarDestino, pestana]);

  const confirmarCambio = useCallback(() => {
    const destinoPendiente = pendiente;
    setPendiente(null);
    bloqueo.current?.descartar?.();
    bloqueo.current = null;
    if (destinoPendiente) aplicarDestino(destinoPendiente.destino, { aviso: destinoPendiente.aviso });
  }, [aplicarDestino, pendiente]);

  // Las pantallas siguen recibiendo un navigation real para el stack, pero
  // navigate('Inicio'|'Vehiculos'|'Perfil') cambia la pestaña sin apilar nada.
  const navegacionLocal = useMemo(() => ({
    ...navigation,
    navigate: (destino, parametros) => {
      if (PANTALLAS[destino]) irA(destino, parametros);
      else navigation.navigate(destino, parametros);
    },
    setParams: (parametros) => {
      if (parametros && Object.prototype.hasOwnProperty.call(parametros, 'aviso')) {
        setAvisos((actuales) => ({ ...actuales, [pestana]: undefined }));
      }
    },
  }), [navigation, irA, pestana]);

  const rutaLocal = useMemo(() => ({
    key: `${route.key}-${pestana}`,
    name: pestana,
    params: { aviso: avisos[pestana] },
  }), [route.key, pestana, avisos]);

  const valorMenu = useMemo(
    () => ({ pestana, irA, registrarBloqueo }),
    [pestana, irA, registrarBloqueo],
  );

  // Deslizar entre pestañas: gesto horizontal, sin animar layout y sin robar el scroll vertical.
  const deslizar = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (evento, gesto) => Math.abs(gesto.dx) > 20
      && Math.abs(gesto.dx) > Math.abs(gesto.dy) * 1.5,
    onPanResponderRelease: (evento, gesto) => {
      if (Math.abs(gesto.dx) < 64) return;
      const actual = ORDEN_PESTANAS.indexOf(pestana);
      const siguiente = gesto.dx < 0 ? actual + 1 : actual - 1;
      if (siguiente >= 0 && siguiente < ORDEN_PESTANAS.length) {
        irA(ORDEN_PESTANAS[siguiente]);
      }
    },
  }), [pestana, irA]);

  const Pantalla = PANTALLAS[pestana];
  const navigationPerfil = useMemo(() => ({
    ...navegacionLocal,
    addListener: (evento, callback) => navigation.addListener(evento, callback),
    dispatch: (accion) => navigation.dispatch(accion),
  }), [navegacionLocal, navigation]);

  return (
    <ContextoMenu.Provider value={valorMenu}>
      <View style={styles.raiz}>
        <View style={styles.escena} {...deslizar.panHandlers}>
          <EntradaAnimada key={pestana} delay={20} style={styles.lleno}>
            <Pantalla navigation={pestana === 'Perfil' ? navigationPerfil : navegacionLocal} route={rutaLocal} />
          </EntradaAnimada>
        </View>
        <MenuInferior pestanaActiva={pestana} onCambiar={irA} />
      </View>
      <ModalConfirmar
        visible={!!pendiente}
        peligro
        titulo="¿Descartar los cambios?"
        mensaje="Si cambiás de pestaña ahora, se pierden los datos que no guardaste."
        textoConfirmar="Descartar cambios"
        textoCancelar="Seguir editando"
        onConfirmar={confirmarCambio}
        onCancelar={() => setPendiente(null)}
      />
    </ContextoMenu.Provider>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colors.background },
  escena: { flex: 1, overflow: 'hidden' },
  lleno: { flex: 1 },
});
