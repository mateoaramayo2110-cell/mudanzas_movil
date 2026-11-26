// Sacar o elegir una foto y achicarla para guardarla en Firestore o en el perfil (como texto base64).
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fotoDemasiadoGrande } from '../utils/vehiculos';

const conCodigo = (codigo, mensaje) => {
  const error = new Error(mensaje);
  error.code = codigo;
  return error;
};

// origen: 'camara' o 'galeria'.
// opcionesExtra: { aspect?: [number, number], ancho?: number, compresion?: number }
// Devuelve "data:image/jpeg;base64,..." o null si la persona canceló.
// Si no dan permiso lanza un error con code 'sin-permiso'; si la foto pesa mucho, 'foto-grande'.
export async function elegirFoto(origen, { aspect = [4, 3], ancho = 800, compresion = 0.6 } = {}) {
  // 1) Pedimos permiso (la cámara o la galería)
  const permiso = origen === 'camara'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) throw conCodigo('sin-permiso', 'Sin permiso para la cámara o la galería');

  // 2) Abrimos la cámara o la galería con el recorte pedido (4:3 vehículos, 1:1 avatar)
  const opciones = { mediaTypes: ['images'], allowsEditing: true, aspect, quality: 1 };
  const resultado = origen === 'camara'
    ? await ImagePicker.launchCameraAsync(opciones)
    : await ImagePicker.launchImageLibraryAsync(opciones);
  if (resultado.canceled || !resultado.assets?.length) return null;

  // 3) La achicamos y la comprimimos para que sea liviana
  const contexto = ImageManipulator.manipulate(resultado.assets[0].uri).resize({ width: ancho });
  const imagen = await contexto.renderAsync();
  const guardada = await imagen.saveAsync({ compress: compresion, format: SaveFormat.JPEG, base64: true });

  const dataUri = `data:image/jpeg;base64,${guardada.base64}`;
  if (fotoDemasiadoGrande(dataUri)) throw conCodigo('foto-grande', 'La foto es muy pesada');
  return dataUri;
}
