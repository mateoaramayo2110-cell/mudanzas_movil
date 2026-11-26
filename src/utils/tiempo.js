// Sin internet, Firestore deja los cambios "en cola" y la promesa no termina nunca
// (se guardan solos cuando vuelve la conexión). Para que la app no quede girando para siempre,
// cortamos la espera a los "ms" milisegundos con el código 'sin-respuesta'.
// JavaScript puro (sin react-native) así lo probamos con npm test.
export function conTiempoLimite(promesa, ms) {
  let reloj;
  const limite = new Promise((_, rechazar) => {
    reloj = setTimeout(() => {
      const error = new Error('Sin respuesta del servidor');
      error.code = 'sin-respuesta';
      rechazar(error);
    }, ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}
