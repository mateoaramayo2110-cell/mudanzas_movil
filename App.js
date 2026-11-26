import React, { useEffect, useState } from 'react';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import PantallaCarga from './src/components/PantallaCarga';

// App es lo primero que se ejecuta cuando abrís la aplicación.
// Mostramos el logo primero y recién después cargamos el resto (Firebase,
// pantallas, navegación). Así la marca aparece en el primer frame.
export default function App() {
  const [Navigation, setNavigation] = useState(null);
  const [error, setError] = useState(null);

  // Las fuentes se cargan en paralelo; hasta que llegan se usa la del sistema.
  useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    let activo = true;
    import('./navigation/Navigation')
      .then((modulo) => {
        if (activo) setNavigation(() => modulo.default);
      })
      .catch(() => {
        if (activo) setError('No se pudo cargar la aplicación. Probá de nuevo.');
      });
    return () => { activo = false; };
  }, []);

  if (error) return <PantallaCarga etiqueta={error} />;
  if (!Navigation) return <PantallaCarga etiqueta="Cargando la aplicación…" />;

  return <Navigation />;
}
