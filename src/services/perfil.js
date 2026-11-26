// Persistencia local del perfil de usuario (foto avatar, teléfono, ciudad, puesto) por uid.
// Además sincroniza el displayName en Firebase Auth cuando se actualizan nombre o apellido.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateProfile } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';
import { refrescarUsuario } from '../auth/AuthContext';

const clavePerfil = (uid) => `@mudanzas_salta_perfil_${uid}`;

// Separa "Nombre Apellido" si todavía no existe perfil guardado en AsyncStorage
export function dividirNombreCompleto(displayName) {
  const limpio = String(displayName || '').trim();
  if (!limpio) return { nombre: '', apellido: '' };
  const partes = limpio.split(/\s+/);
  if (partes.length === 1) return { nombre: partes[0], apellido: '' };
  return {
    nombre: partes.slice(0, -1).join(' '),
    apellido: partes[partes.length - 1],
  };
}

export async function obtenerPerfilLocal(usuario) {
  const uid = usuario?.uid;
  const base = dividirNombreCompleto(usuario?.displayName);
  const defecto = {
    nombre: base.nombre,
    apellido: base.apellido,
    telefono: '',
    ciudad: 'Salta Capital',
    puesto: 'Operador de Flota',
    fotoPerfil: null,
  };
  if (!uid) return defecto;
  try {
    const raw = await AsyncStorage.getItem(clavePerfil(uid));
    if (!raw) return defecto;
    const guardado = JSON.parse(raw);
    return { ...defecto, ...guardado };
  } catch {
    return defecto;
  }
}

export async function guardarPerfilLocal(uid, datos) {
  if (!uid) return;
  const actual = await obtenerPerfilLocal({ uid });
  const siguiente = { ...actual, ...datos };
  await AsyncStorage.setItem(clavePerfil(uid), JSON.stringify(siguiente));
  return siguiente;
}

export async function guardarPerfilCompleto(usuario, datos) {
  const uid = usuario?.uid;
  if (!uid) throw new Error('Sesión no disponible');

  const limpio = {
    nombre: String(datos.nombre || '').trim(),
    apellido: String(datos.apellido || '').trim(),
    telefono: String(datos.telefono || '').trim(),
    ciudad: String(datos.ciudad || '').trim() || 'Salta Capital',
    puesto: String(datos.puesto || '').trim() || 'Operador de Flota',
    fotoPerfil: datos.fotoPerfil ?? null,
  };

  await guardarPerfilLocal(uid, limpio);

  const nuevoNombre = `${limpio.nombre} ${limpio.apellido}`.trim();
  if (auth?.currentUser && nuevoNombre && auth.currentUser.displayName !== nuevoNombre) {
    await updateProfile(auth.currentUser, { displayName: nuevoNombre });
    await refrescarUsuario();
  }

  return limpio;
}
