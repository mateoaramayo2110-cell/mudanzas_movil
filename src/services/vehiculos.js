// Todo lo que habla con Firestore sobre vehículos está acá (las pantallas no tocan Firestore directo).
// Colección "vehiculos": cada documento se llama como la patente, así no se puede repetir.
import {
  collection, doc, getDoc, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, updateDoc, deleteField,
} from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { conTiempoLimite } from '../utils/tiempo';

const COLECCION = 'vehiculos';
// Campos que se pueden dejar vacíos: si al editar los borrás, los sacamos del documento
const OPCIONALES = ['anio', 'kilometraje', 'observaciones', 'foto'];
// Sin internet, updateDoc queda esperando para siempre (el cambio se guarda cuando vuelve la conexión).
// Cortamos a los 10 segundos para avisar y no dejar la pantalla trabada.
const ESPERA_MS = 10000;

function asegurarDb() {
  if (!db) {
    const error = new Error('Firestore no está configurado');
    error.code = 'unavailable';
    throw error;
  }
}

// Escucha la lista en tiempo real: cada vez que alguien agrega o cambia un vehículo, nos avisa.
// Devuelve una función para dejar de escuchar (se llama al salir de la pantalla).
export function escucharVehiculos(onDatos, onError) {
  if (!db) {
    onError('unavailable');
    return () => {};
  }
  const consulta = query(collection(db, COLECCION), orderBy('patente'));
  return onSnapshot(
    consulta,
    (snap) => onDatos(snap.docs.map((d) => d.data())),
    (error) => onError(error.code),
  );
}

// Trae un vehículo una sola vez (para llenar el formulario al editar)
export async function obtenerVehiculo(patente) {
  asegurarDb();
  const snap = await getDoc(doc(db, COLECCION, patente));
  return snap.exists() ? snap.data() : null;
}

// Agrega un vehículo nuevo. Usamos una transacción para revisar y guardar "de una":
// si dos personas cargan la misma patente al mismo tiempo, solo entra una.
export async function crearVehiculo(vehiculo) {
  asegurarDb();
  const ref = doc(db, COLECCION, vehiculo.patente);
  await runTransaction(db, async (t) => {
    const existe = await t.get(ref);
    if (existe.exists()) {
      const error = new Error('Ya existe un vehículo con esa patente');
      error.code = 'patente-repetida';
      throw error;
    }
    t.set(ref, { ...vehiculo, creadoEn: serverTimestamp(), actualizadoEn: serverTimestamp() });
  });
}

// Modifica un vehículo. La patente no se cambia nunca (es el nombre del documento).
// Los opcionales que no vienen se borran del documento (por ejemplo, si sacaste la foto).
export async function actualizarVehiculo(patente, cambios) {
  asegurarDb();
  const { patente: _ignorada, ...datos } = cambios;
  for (const campo of OPCIONALES) {
    if (datos[campo] === undefined) datos[campo] = deleteField();
  }
  await conTiempoLimite(updateDoc(doc(db, COLECCION, patente), { ...datos, actualizadoEn: serverTimestamp() }), ESPERA_MS);
}

// Baja lógica: no se borra, queda "Fuera de Servicio" (igual que en el sistema web)
export async function darDeBajaVehiculo(patente) {
  asegurarDb();
  await conTiempoLimite(updateDoc(doc(db, COLECCION, patente), { estado: 'Fuera de Servicio', actualizadoEn: serverTimestamp() }), ESPERA_MS);
}

// Vuelve a estar disponible un vehículo dado de baja
export async function reactivarVehiculo(patente) {
  asegurarDb();
  await conTiempoLimite(updateDoc(doc(db, COLECCION, patente), { estado: 'Disponible', actualizadoEn: serverTimestamp() }), ESPERA_MS);
}
