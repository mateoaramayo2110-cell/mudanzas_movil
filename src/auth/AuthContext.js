import { createContext, useContext } from 'react';
import { auth } from '../config/firebaseConfig';

// Acá compartimos con todas las pantallas quién está logueado y si ya verificó el correo.
// El valor lo pone Navigation.js, que es el que escucha a Firebase.
export const AuthContext = createContext({ usuario: null, verificado: false });

export const useAuth = () => useContext(AuthContext);

// Le pregunta a Firebase de nuevo por el usuario (por ejemplo, después de tocar el link del correo).
// También pide un token nuevo: sin eso, Firestore todavía cree que el correo no está verificado.
// Cuando el token cambia, Navigation se entera solo y, si ya verificó, lo manda al Inicio.
export async function refrescarUsuario() {
  const usuario = auth?.currentUser;
  if (!usuario) return false;
  await usuario.reload();
  await usuario.getIdToken(true);
  return auth.currentUser.emailVerified;
}
