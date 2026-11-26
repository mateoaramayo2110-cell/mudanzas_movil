// Decide cómo se ve un campo:
//  'error'  → borde rojo y mensaje debajo
//  'ok'     → borde verde (ya lo completaste bien)
//  'neutro' → normal (todavía no lo tocaste, o es opcional y está vacío)
// El error recién se muestra cuando saliste del campo (tocado) o tocaste el botón (enviado),
// así no te retamos mientras estás escribiendo (lo pide el PDF del profe).
export function estadoCampo({ error, tocado, enviado, valor }) {
  if (!tocado && !enviado) return 'neutro';
  if (error) return 'error';
  return String(valor ?? '').trim() ? 'ok' : 'neutro';
}
