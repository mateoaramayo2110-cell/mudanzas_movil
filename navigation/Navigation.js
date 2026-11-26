import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onIdTokenChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../src/config/firebaseConfig';
import Login from '../screens/Login';
import SignUp from '../screens/SignUp';
import PanelConMenu from './PanelConMenu';
import Perfil from '../screens/Perfil';
import VerificarCorreo from '../screens/VerificarCorreo';
import Vehiculos from '../screens/Vehiculos';
import FormVehiculo from '../screens/FormVehiculo';
import { AuthContext, refrescarUsuario } from '../src/auth/AuthContext';
import colors, { contraste } from '../src/theme/colors';
import fonts from '../src/theme/fonts';
import PantallaCarga from '../src/components/PantallaCarga';
import BotonInicioHeader from '../src/components/BotonInicioHeader';

// [S2.07] Creamos la "pila" de pantallas: cada pantalla nueva se apila encima de la anterior
const Stack = createStackNavigator();

export default function Navigation() {
  // [S2.07] Acá guardamos quién está logueado. undefined = todavía no sabemos, null = nadie, objeto = el usuario.
  // "verificado" dice si ya tocó el enlace del correo, y "version" sube en cada aviso de Firebase
  // para que la pantalla se redibuje aunque Firebase nos pase el mismo objeto de usuario
  const [sesion, setSesion] = useState({ user: undefined, verificado: false, version: 0 });
  const { user, verificado } = sesion;

  // [S2.07] Firebase nos avisa cuando alguien inicia o cierra sesión, y también cuando se renueva
  // su token (por ejemplo, después de verificar el correo). Ahí actualizamos la sesión.
  useEffect(() => {
    if (!auth) return;
    return onIdTokenChanged(auth, (u) =>
      setSesion((s) => ({ user: u, verificado: !!u?.emailVerified, version: s.version + 1 })));
  }, []);

  const authContextValue = useMemo(
    () => ({ usuario: user, verificado, refrescarUsuario }),
    [user, verificado],
  );

  // [S2.13] Si faltan datos de Firebase en el .env, mostramos este aviso en vez de que se rompa la app
  if (!isFirebaseConfigured) {
    return (
      <SafeAreaProvider>
        <View style={styles.center}>
          <Text style={styles.message}>
            Falta configurar Firebase. Copiá .env.example como .env y completá los datos de tu proyecto.
          </Text>
        </View>
      </SafeAreaProvider>
    );
  }

  // Mientras Firebase se fija si hay sesión, mostramos el logo en vez de un esqueleto:
  // así la marca aparece en el primer frame y no depende de las fuentes.
  if (user === undefined) {
    return (
      <SafeAreaProvider>
        <PantallaCarga etiqueta="Verificando tu sesión…" />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      {/* Compartimos la sesión con todas las pantallas (las lee useAuth()) */}
      <AuthContext.Provider value={authContextValue}>
        <NavigationContainer>
          <Stack.Navigator
            // [S2.08] Estilo de la barra de arriba, igual en Android y en iPhone
            screenOptions={{
              headerStyle: {
                backgroundColor: colors.primary, // [S1.05] barra naranja de la marca
                elevation: 3, // Sombra para Android
                shadowColor: '#000', // Sombra para iOS
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 4,
              },
              headerTintColor: contraste.sobrePrimary, // blanco sobre el naranja, como en el resto de la app
              headerBackTitle: 'Volver', // el texto del botón de atrás también queda en español
              headerBackTruncatedTitle: 'Volver', // evita el "Back" de React Navigation al cortar el título en iOS
              headerBackAccessibilityLabel: 'Volver', // y lo que lee el lector de pantalla
              headerTitleStyle: {
                fontFamily: fonts.bold, // [S1.06] título en Poppins negrita
                fontSize: 18,
              },
              headerTitleAlign: 'center', // Centrado en Android e iOS
              // En React Navigation 7 "headerBackTitleVisible" ya no existe: sin esto
              // iOS muestra el título anterior y, si no entra, cae al "Back" en inglés.
              headerBackButtonDisplayMode: 'minimal',
              cardStyle: { backgroundColor: colors.background }, // fondo gris clarito de todas las pantallas
            }}
          >
            {/* [S2.07] Tres casos: verificado → Inicio; logueado sin verificar → Verificá tu correo;
                sin sesión → Acceso y Registro. Al Inicio no entra nadie sin verificar el correo. */}
            {user && verificado ? (
              <>
                <Stack.Screen
                  name="Inicio"
                  component={PanelConMenu}
                  options={{ title: 'Mudanzas Salta' }}
                />
                {/* El CRUD de vehículos: la lista y el formulario (el título cambia si es agregar o editar) */}
                <Stack.Screen
                  name="Vehiculos"
                  component={Vehiculos}
                  options={({ navigation }) => ({
                    title: 'Vehículos',
                    headerRight: () => <BotonInicioHeader navigation={navigation} />,
                  })}
                />
                <Stack.Screen
                  name="Perfil"
                  component={Perfil}
                  options={({ navigation }) => ({
                    title: 'Mi Perfil',
                    headerRight: () => <BotonInicioHeader navigation={navigation} />,
                  })}
                />
                <Stack.Screen
                  name="FormularioVehiculo"
                  component={FormVehiculo}
                  options={({ route, navigation }) => ({
                    title: route.params?.patente ? 'Editar vehículo' : 'Agregar vehículo',
                    headerRight: () => <BotonInicioHeader navigation={navigation} />,
                  })}
                />
              </>
            ) : user ? (
              <Stack.Screen
                name="VerificarCorreo"
                component={VerificarCorreo}
                options={{ title: 'Verificá tu correo' }}
              />
            ) : (
              <>
                <Stack.Screen
                  name="Acceso"
                  component={Login}
                  options={{ title: 'Iniciar Sesión' }}
                />
                <Stack.Screen
                  name="Registro"
                  component={SignUp}
                  options={{ title: 'Crear Cuenta' }}
                />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </AuthContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  message: {
    textAlign: 'center',
    fontSize: 16,
    color: colors.textDark,
    fontFamily: fonts.regular,
  },
});
