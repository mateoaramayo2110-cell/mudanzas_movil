// [S1.01 / S1.02] Acá conectamos la app con el proyecto que creamos en Firebase (con login por correo y contraseña).
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// [S2.13] Función que limpia los datos del .env: saca espacios, la comilla del principio
// y las comillas o comas del final. Ej: entra "AIzaSyB123", y sale AIzaSyB123
// Lo hicimos porque si se cuela una comilla, Firebase tira error de API key.
const clean = (val) => (val ? String(val).trim().replace(/^["']|["',]+$/g, '').trim() : '');

// [S1.03] Los 6 datos de Firebase los leemos del archivo .env (así no se suben a GitHub)
// y a cada uno lo pasamos por clean() antes de usarlo [S2.13]
const firebaseConfig = {
  apiKey: clean(process.env.EXPO_PUBLIC_FIREBASE_API_KEY),
  authDomain: clean(process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: clean(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
  storageBucket: clean(process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(process.env.EXPO_PUBLIC_FIREBASE_APP_ID),
};

// [S2.13] Da true solo si están los 6 datos. Si falta alguno, la app muestra un aviso en vez de romperse (ver Navigation.js)
export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean);

let auth = null;
let db = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig); // conectamos con nuestro proyecto de Firebase
  try {
    // activamos el login y guardamos la sesión en el celular (por eso si cerrás la app seguís logueado).
    // En la versión web (navegador) no existe esa forma de guardar: ahí usamos la normal de Firebase
    auth = Platform.OS === 'web'
      ? getAuth(app)
      : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (error) {
    if (error.code !== 'auth/already-initialized') throw error; // si es otro error, lo dejamos saltar
    auth = getAuth(app); // si ya estaba activado, usamos el que ya existe
  }
  auth.languageCode = 'es'; // los correos de Firebase (verificación, cambiar clave) llegan en español
  db = getFirestore(app); // [S1.01] Firestore: la base de datos donde guardamos los vehículos
}

export { auth, db }; // auth lo usan las pantallas de sesión; db, las de vehículos
