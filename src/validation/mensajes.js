// Todos los textos de error de la app en un solo lugar, así decimos siempre lo mismo
// (lo recomienda el PDF del profe: "catálogo centralizado de mensajes").
// Ojo: este archivo es JavaScript puro (sin react-native) para poder probarlo con npm test.

export const M = {
  // correo
  correoVacio: 'Ingresá tu correo',
  correoEspacios: 'El correo no puede contener espacios en blanco',
  correoFormato: 'Revisá el correo. Ejemplo: usuario@dominio.com',
  // nombre y apellido
  nombreVacio: 'Escribí tu nombre',
  apellidoVacio: 'Escribí tu apellido',
  soloLetras: 'Solo puede contener letras, espacios y guiones',
  nombreInvalido: 'Ingresá un nombre válido',
  apellidoInvalido: 'Ingresá un apellido válido',
  largoNombre: 'Tiene que tener entre 2 y 50 caracteres',
  largoApellido: 'Tiene que tener entre 2 y 80 caracteres',
  textoCorto: 'Hasta 60 caracteres',
  // teléfono
  telefonoVacio: 'Ingresá tu teléfono',
  telefonoFormato: 'El teléfono solo puede contener números (o un "+" al inicio)',
  telefonoLargoLocal: 'El teléfono debe tener exactamente 10 dígitos',
  telefonoLargoInternacional: 'Con "+" internacional debe tener entre 11 y 13 caracteres',
  // contraseña
  claveVacia: 'Ingresá tu contraseña',
  claveDebil: 'La contraseña no cumple los requisitos',
  confirmarVacio: 'Repetí la contraseña',
  claveNoCoincide: 'Las contraseñas no coinciden',
  // errores que vienen de Firebase
  loginGenerico: 'No pudimos iniciar sesión. Revisá tu correo y tu contraseña',
  sinConexion: 'No pudimos conectarnos. Revisá que tengas internet y probá de nuevo',
  muchosIntentos: 'Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo',
  servicioCaido: 'El servicio no está disponible ahora. Probá más tarde',
  correoEnUso: 'Ya hay una cuenta con ese correo. Probá iniciar sesión',
  sinPermiso: 'No tenés permiso. Verificá tu correo y volvé a entrar',
  sinRespuesta: 'No hay conexión. El cambio se guarda solo cuando vuelvas a tener internet',
  // vehículos
  patenteVacia: 'Ingresá la patente',
  patenteFormato: 'La patente tiene que ser como ABC123 o AB123CD',
  patenteRepetida: (patente) =>
    `Ya hay un vehículo con la patente ${patente}. Si no lo ves en la lista, fijate en el filtro "Fuera de servicio"`,
  marcaVacia: 'Ingresá la marca y el modelo',
  marcaLargo: 'Tiene que tener entre 2 y 100 caracteres',
  marcaSimbolos: 'Solo letras, números, espacios, guiones, puntos, / y paréntesis',
  tipoVacio: 'Elegí el tipo de vehículo',
  estadoVacio: 'Elegí el estado',
  kgVacio: 'Ingresá la capacidad en kg',
  kgRango: 'La capacidad va de 100 a 40.000 kg',
  m3Vacio: 'Ingresá el volumen en m³',
  m3Rango: 'El volumen va de 1 a 100 m³',
  anioRango: (max) => `El año va de 1980 a ${max}`,
  kmRango: 'El kilometraje va de 0 a 2.000.000 km',
  numeroInvalido: 'Escribí solo números',
  obsLargo: 'Hasta 300 caracteres',
  fotoGrande: 'La foto es muy pesada. Probá con otra',
  fotoSinPermiso: 'Necesitamos permiso para usar la cámara o la galería. Activalo en la configuración del celular',
};

// Pasamos el código de error de Firebase Authentication a un mensaje entendible.
// Correo o clave incorrectos dan SIEMPRE el mismo mensaje, así no se puede averiguar
// qué correos están registrados (lo pide el PDF del profe).
export function mensajeErrorAuth(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return M.loginGenerico;
    case 'auth/network-request-failed':
      return M.sinConexion;
    case 'auth/too-many-requests':
      return M.muchosIntentos;
    case 'auth/email-already-in-use':
      return M.correoEnUso;
    default:
      return M.servicioCaido;
  }
}

// Lo mismo, pero para los errores de Firestore (la base de datos)
export function mensajeErrorFirestore(code) {
  switch (code) {
    case 'permission-denied':
      return M.sinPermiso;
    case 'sin-respuesta':
      return M.sinRespuesta;
    case 'unavailable':
    case 'deadline-exceeded':
      return M.sinConexion;
    default:
      return M.servicioCaido;
  }
}
