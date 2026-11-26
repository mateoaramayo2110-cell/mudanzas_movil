// [S1.05] Acá tenemos todos los colores de Mudanzas Salta juntos, así no los escribimos a mano en cada pantalla.
// Si el cliente quiere cambiar un color, se cambia acá y listo, se actualiza en toda la app.
export const colors = {
  // Primarios (Tonos de Naranja y Fuego)
  primary: '#FF7A00',        // el naranja principal: barra de arriba, botones e íconos
  primaryDark: '#D43216',    // naranja más oscuro: el ojito de la clave y los links
  primaryLight: '#FFA600',   // naranja clarito, por si lo necesitamos
  primaryApagado: '#A8521A', // naranja apagado para acciones deshabilitadas (nada de gris)

  // Secundarios y Acentos (Rojos dinámicos)
  accent: '#FF4000',         // rojo anaranjado para resaltar cosas
  danger: '#E10E0E',         // rojo de peligro: lo usa el botón de cerrar sesión
  dangerBg: '#FDECEC',       // fondo suave para banners de error
  warning: '#FFC107',        // amarillo de aviso (sale del manual de marca)
  coral: '#FC7753',          // coral (también del manual de marca)
  success: '#2ECC71',        // verde de estado positivo / campo válido
  successDark: '#117A65',    // verde oscuro accesible (contraste AA sobre fondo claro)
  successBg: '#E8F8F5',      // fondo suave para avisos de éxito y badges

  // Fondos y Superficies
  background: '#F8F9FA',     // gris re clarito del fondo de las pantallas
  cardBackground: '#FFFFFF', // blanco de las tarjetas
  inputBackground: '#FFFFFF',// blanco de los campos de texto
  surfaceMuted: '#FAFAFA',   // fondo suave de inputs y opciones
  primarySoft: '#FFF4E8',    // naranja muy suave para íconos y selecciones
  hero: '#161616',           // carbón del panel superior del inicio

  // Textos y Neutros
  textDark: '#1A1A1A',       // casi negro, para títulos y lo que escribís
  textMuted: '#666666',      // gris para subtítulos
  textLight: '#9E9E9E',      // gris clarito para cosas menos importantes
  placeholder: '#9E9E9E',    // gris claro para placeholders: se leen sin competir con lo que escribís
  textWhite: '#FFFFFF',      // blanco para el texto arriba de los botones

  // Bordes y Divisores
  border: '#FFE0B2',         // borde naranja clarito de tarjetas y campos
  borderFocus: '#FF7A00',    // borde naranja cuando tocás un campo
  borderLight: '#EEEEEE',    // borde gris suave
};

// Una sola fuente de verdad para las combinaciones texto/fondo.
// Preferencia visual: blanco sobre el naranja de marca (como siempre estuvo).
// Nota: blanco/#FF7A00 = 2.61:1 (no llega a AA 4.5:1); oscuro/#FF7A00 = 6.66:1.
// Si algún día queremos cumplir AA, se cambia solo sobrePrimary acá y se aplica en toda la app.
export const contraste = {
  sobrePrimary: colors.textWhite,      // blanco sobre #FF7A00 (preferencia visual)
  sobrePrimaryDark: colors.textWhite,  // #FFFFFF sobre #D43216 = 4.92:1 (sí cumple AA)
  sobreDanger: colors.textWhite,       // #FFFFFF sobre #E10E0E = 4.92:1 (sí cumple AA)
  deshabilitado: colors.primaryApagado, // #A8521A sobre #FFF4E8 = 4.98:1, naranja apagado
  acentoClaro: colors.primaryDark,     // #D43216 sobre blanco/#F8F9FA >= 4.67:1
  acentoPositivo: colors.successDark,  // #117A65 sobre #E8F8F5 = 4.80:1
  sobreDangerBg: colors.textDark,      // error en fondo suave: el ícono rojo basta
};

export default colors; // lo exportamos para usarlo así: import colors from '../src/theme/colors'
