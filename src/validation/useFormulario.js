import { useMemo, useState } from 'react';
import { estadoCampo } from './estadoCampo.js';

export { estadoCampo };

// Hook que maneja un formulario entero: los valores, qué campos ya tocaste y los errores.
// "validar" es una de las funciones de reglas.js (validarRegistro, validarLogin, validarVehiculo…)
export function useFormulario(inicial, validar) {
  const [valores, setValores] = useState(inicial);
  const [tocados, setTocados] = useState({}); // campos de los que ya saliste
  const [enviado, setEnviado] = useState(false); // ¿ya tocaste el botón?

  // Los errores se recalculan siempre, así se actualizan mientras corregís
  const todos = useMemo(() => validar(valores), [valores, validar]);

  const estado = (campo) =>
    estadoCampo({ error: todos[campo], tocado: !!tocados[campo], enviado, valor: valores[campo] });

  // Solo mostramos el error de los campos que ya corresponde mostrar
  const errores = Object.fromEntries(
    Object.entries(todos).filter(([campo]) => estado(campo) === 'error'),
  );

  return {
    valores,
    errores,
    estado,
    esValido: Object.keys(todos).length === 0,
    cambiar: (campo, valor) => setValores((v) => ({ ...v, [campo]: valor })),
    tocar: (campo) => setTocados((t) => ({ ...t, [campo]: true })),
    // Al tocar el botón: marca todos los errores y dice si se puede seguir
    enviar: () => {
      setEnviado(true);
      return Object.keys(todos).length === 0;
    },
    // Para cargar datos nuevos (por ejemplo, al editar un vehículo)
    reiniciar: (nuevos) => {
      setValores(nuevos);
      setTocados({});
      setEnviado(false);
    },
  };
}
