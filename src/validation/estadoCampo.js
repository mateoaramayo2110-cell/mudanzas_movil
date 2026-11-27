// Decide cómo se ve un campo:
//  'error'  → borde rojo y mensaje debajo
//  'ok'     → borde/tilde verde (el valor es válido)
//  'neutro' → normal (vacío u opcional sin valor)
// El error se muestra si saliste del campo, enviaste, o si ya hay contenido inválido
// mientras escribís (feedback inmediato ante datos mal puestos). Un campo vacío requerido
// no se marca en rojo solo por estar vacío hasta que haya interacción.
// Por defecto el OK espera interacción; en formularios donde se pida feedback inmediato
// (ej. registro), se puede pasar okInmediato: true. mostrarOk: false desactiva el verde
// (útil en login por seguridad).
export function estadoCampo({ error, tocado, enviado, valor, okInmediato = false, mostrarOk = true }) {
  const textoValor = String(valor ?? '');
  const tieneValor = textoValor.trim().length > 0;
  const tieneContenido = textoValor.length > 0;

  if (error) {
    if (tocado || enviado || tieneContenido) return 'error';
    return 'neutro';
  }

  if (!tieneValor) return 'neutro';
  if (!mostrarOk) return 'neutro';
  return okInmediato || tocado || enviado ? 'ok' : 'neutro';
}
