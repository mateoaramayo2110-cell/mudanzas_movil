# CRUD de Vehículos + Login/Registro corregidos – Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app de Mudanzas Salta tenga un CRUD de vehículos en Firestore (con foto y modales), el registro con verificación por correo, y el login y el registro con errores debajo de cada campo, como pidió el profe.

**Architecture:**
- Las reglas de validación y los mensajes son JavaScript puro (`src/validation/`, `src/utils/`), sin React Native, y se prueban con `node --test`.
- Las pantallas usan un hook de formulario (`useFormulario`) y un campo reutilizable (`CampoTexto`).
- Solo `src/services/` habla con Firebase.
- `Navigation.js` decide qué pantallas se ven según haya sesión y el correo esté verificado.

**Tech Stack:** Expo SDK 57, React Native 0.86, React Navigation 7 (stack), Firebase JS SDK 12 (Auth y Firestore), `expo-image-picker`, `expo-image-manipulator`, Node 24 (`node:test`).

**Spec:** `docs/superpowers/specs/2026-10-28-crud-vehiculos-design.md`

## Global Constraints

- Todos los textos que ve el usuario van en **voseo** ("Ingresá", "Revisá", "Tocá"), sin mezclar con "tú" ni con "usted".
- Colores **solo** de `src/theme/colors.js`; letras **solo** de `src/theme/fonts.js` (Poppins). No se agregan colores nuevos, salvo el verde de "ok" que ya usa Home (`#2ECC71` / `#117A65`).
- Los errores de los campos van **debajo del campo** (texto rojo + ícono + borde rojo). **Nunca** se usa `Alert.alert` para errores de campos. Al corregir un campo tocado, el borde se pone verde.
- Cuándo se muestra un error: después de salir del campo (onBlur) o de tocar el botón. Una vez visible, se actualiza mientras se escribe.
- Los botones principales están grises hasta que el formulario es válido. Tocarlos estando grises no envía nada y marca todos los errores.
- Comentarios en el código: en castellano, informales, como los que ya tiene el proyecto ("// acá guardamos…"). Si el código viene de una tarea del Scrum, se conserva su marca `[S1.xx]`.
- Lista cerrada de tipos: `Utilitario Mediano`, `Furgón Urbano`, `Camión Liviano`, `Camión Pesado`.
- Lista cerrada de estados: `Disponible`, `En Viaje`, `En Mantenimiento`, `Fuera de Servicio`.
- Rangos: kg 100–40000 · m³ 1–100 · año 1980–(año actual + 1) · km 0–2000000 · marca y modelo 2–100 caracteres · observaciones ≤ 300 · nombre y apellido 2–40 letras.
- Clave de registro: ≥ 8 caracteres, con mayúscula, minúscula, número y símbolo. En el login **no** se valida el formato de la clave, solo que no esté vacía, y **nunca** se le hace `trim()`.
- Regex de correo (la del PDF del profe): `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`.
- Patente: `^[A-Z]{3}\d{3}$` (vieja) o `^[A-Z]{2}\d{3}[A-Z]{2}$` (Mercosur), ya normalizada. Es el id del documento en la colección `vehiculos`.
- Baja **lógica**: estado `Fuera de Servicio`. Nunca `deleteDoc`.
- Foto: JPEG, ancho 800 px, compresión 0.6, guardada como data URI base64 en el campo `foto`. Si el data URI supera 900000 caracteres, se rechaza.
- Pruebas: `npm test` → `node --test "tests/*.test.js"`. Los archivos de `src/validation/` y `src/utils/` no pueden importar `react-native`, `expo` ni `firebase`, y entre ellos se importan **con** la extensión `.js`.
- Compilación: `npx expo export --platform android --output-dir <temp>` termina con `Exported`. La carpeta temporal se borra después.
- Trabajo en la rama `crud-vehiculos` de `C:\mudanza movil\mudanzas-login`. **No** se hace `git push`.

## Review Focus

1. **Patente escrita a mano de cualquier forma** (`ab 123 cd`, `AB-123-CD`, ` abc123 `): se normaliza a `AB123CD` o `ABC123` antes de validar y de usarla como id. → test en la Task 2.
2. **Números con formato argentino**: `1.500` en kg debe leerse como 1500, y `12,5` en m³ como 12.5. Un texto como `12a` es inválido. → test en la Task 2.
3. **Correos raros**: mayúsculas o espacios al final pasan después del `trim()`. Un dominio correcto o desconocido (`empresa.com.ar`) **no** muestra sugerencia. → test en la Task 2.
4. **Firestore rechaza o no hay conexión al guardar** (`permission-denied` porque el token todavía no tiene el correo verificado, `unavailable`): aparece un mensaje claro, el formulario no se borra y el botón vuelve a estar disponible. → test de `mensajeErrorFirestore` en la Task 2. Además, en la Task 4 se fuerza a renovar el token al verificar.
5. **Foto muy pesada** después de comprimir: se rechaza con un mensaje y no se intenta guardar. → test de `fotoDemasiadoGrande` en la Task 2.

---

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `src/validation/mensajes.js` | Catálogo de textos de error y `mensajeErrorAuth` / `mensajeErrorFirestore` |
| `src/validation/reglas.js` | Reglas puras: correo, sugerencia, nombre, clave, patente, números y vehículo completo |
| `src/utils/vehiculos.js` | Puro: `filtrarVehiculos`, `formatearCapacidad`, `fotoDemasiadoGrande` |
| `src/validation/useFormulario.js` | Hook: valores, tocados, enviado, errores visibles, `estadoCampo` |
| `src/components/CampoTexto.js` | Etiqueta, ícono, input, ojito opcional, error debajo, borde rojo o verde |
| `src/components/ModalConfirmar.js` | Modal de sí o no (baja, reactivar, salir sin guardar) |
| `src/components/ModalOpciones.js` | Modal con una lista de opciones (foto, tipo, estado) |
| `src/auth/AuthContext.js` | Contexto: `usuario`, `verificado`, `refrescarUsuario()` |
| `src/services/vehiculos.js` | Firestore: escuchar, crear, actualizar, dar de baja, reactivar |
| `src/services/fotos.js` | Cámara o galería → data URI comprimido |
| `src/config/firebaseConfig.js` | Agrega `db` (Firestore) y `auth.languageCode = 'es'` |
| `navigation/Navigation.js` | Tres grupos de pantallas: sin sesión, sin verificar y verificado |
| `screens/VerificarCorreo.js` | Pantalla nueva |
| `screens/SignUp.js`, `screens/Login.js` | Se reescriben con `CampoTexto` y `useFormulario` |
| `screens/ModalOlvideClave.js` | Modal "¿Olvidaste tu contraseña?" |
| `screens/Home.js` | Agrega el botón "Gestionar vehículos" |
| `screens/Vehiculos.js`, `screens/FormVehiculo.js` | El CRUD |
| `tests/*.test.js` | Pruebas de reglas, mensajes, utils y estadoCampo |

---

### Task 1: Unir las dos versiones y preparar el proyecto

**Files:**
- Modify: `App.js`, `src/theme/colors.js`, `src/theme/fonts.js`, `src/config/firebaseConfig.js`, `navigation/Navigation.js`, `screens/Home.js`, `screens/Login.js`, `screens/SignUp.js`, `package.json`
- Create: `docs/superpowers/specs/2026-10-28-crud-vehiculos-design.md` (ya copiado), este plan

**Interfaces:**
- Produces: la rama `crud-vehiculos` con el código de Mateo (55eadd3), los comentarios del Scrum y los arreglos de Mario; el script `npm test`; `expo-image-picker` y `expo-image-manipulator` instalados.

- [ ] **Step 1: Crear la rama.** `git switch -c crud-vehiculos`. Los cambios sin commit viajan con la rama. El `git stash` existente no se toca.
- [ ] **Step 2: Traer los comentarios.** Copiar sobre la carpeta de trabajo los 8 archivos comentados desde `C:\Users\gaboo\Downloads\login-signup-alumnos (2)\login-signup-alumnos`: `App.js`, `navigation/Navigation.js`, `screens/Login.js`, `screens/SignUp.js`, `screens/Home.js`, `src/config/firebaseConfig.js`, `src/theme/colors.js` y `src/theme/fonts.js`.
- [ ] **Step 3: Volver a aplicar los arreglos de Mario** que pisó la copia:
  - `Navigation.js`: el texto "Copiá .env.example como .env y completá…".
  - `Home.js`:
    - el `useEffect` con `onIdTokenChanged(auth, (user) => setUserName(user?.displayName || 'Usuario'))` en lugar del `reload()`, importando `onIdTokenChanged`;
    - "¿Seguro que querés cerrar sesión?" y "Cerraste sesión correctamente.";
    - el cartel "Sesión iniciada";
    - el texto "Hacemos mudanzas locales y a todo el país, y fletes urbanos.".

  Login y SignUp se reescriben en las Tasks 5 y 6, así que acá no se tocan.
- [ ] **Step 4: Instalar las librerías.** `npx expo install expo-image-picker expo-image-manipulator`. Agregar a `package.json` el script `"test": "node --test \"tests/*.test.js\""`.
- [ ] **Step 5: Verificar.** `git diff --stat 55eadd3 -- package.json` muestra solo las 2 dependencias y el script. La compilación de Android termina con `Exported`.
- [ ] **Step 6: Commit.** `git add -A` (verificar antes que `.env` y `.env.mateo.local` **no** aparecen en `git status`), mensaje `chore: unir comentarios del Scrum y arreglos de Mario; agregar image-picker y spec`.

---

### Task 2: Reglas, mensajes y utilidades (puro, con TDD)

**Files:**
- Create: `src/validation/mensajes.js`, `src/validation/reglas.js`, `src/utils/vehiculos.js`
- Test: `tests/reglas.test.js`, `tests/mensajes.test.js`, `tests/vehiculos-utils.test.js`

**Interfaces:**
- Produces (todas las funciones `validarX` devuelven `null` si está bien, o el **texto** del error):
  - `mensajes.js`: el objeto `M` con los textos; `mensajeErrorAuth(code: string): string`; `mensajeErrorFirestore(code: string): string`.
  - `reglas.js`:
    - constantes `TIPOS_VEHICULO: string[]` y `ESTADOS_VEHICULO: string[]`;
    - `validarCorreo(s)`, `sugerirCorreo(s): string|null`;
    - `validarNombre(s, campo: 'nombre'|'apellido')`;
    - `requisitosClave(s): {largo, mayuscula, minuscula, numero, simbolo}` (booleanos), `validarClave(s)`, `validarConfirmacion(clave, conf)`, `validarClaveLogin(s)`;
    - `normalizarPatente(s): string`, `validarPatente(s)`;
    - `leerNumero(s: string, {decimales: boolean}): number|null`;
    - `validarVehiculo(datos, {anioActual: number}): {[campo]: string}`, donde las claves que faltan quieren decir que el campo está bien;
    - `validarRegistro(datos): {[campo]: string}` y `validarLogin(datos): {[campo]: string}`.
  - `utils/vehiculos.js`:
    - `filtrarVehiculos(lista, {texto: string, filtro: 'activos'|estado}): Vehiculo[]`;
    - `formatearCapacidad(kg, m3): string` (devuelve `"1.500 kg · 12 m³"`);
    - `fotoDemasiadoGrande(dataUri: string): boolean`.
  - La forma de un `Vehiculo` es `{patente, marcaModelo, tipo, capacidadKg, capacidadM3, estado, anio?, kilometraje?, observaciones?, foto?}`.

- [ ] **Step 1: Escribir las pruebas que fallan** (`import test from 'node:test'`, `assert from 'node:assert/strict'`):

```js
// reglas.test.js
test('correo válido con espacios', () => assert.equal(validarCorreo('  Juan.Perez@Gmail.com '), null));
test('correo vacío', () => assert.equal(validarCorreo(''), M.correoVacio));
test('correo sin dominio', () => assert.equal(validarCorreo('juan@gmail'), M.correoFormato));
test('correo con espacio', () => assert.equal(validarCorreo('juan gmail.com'), M.correoFormato));
test('sugiere gmail', () => assert.equal(sugerirCorreo('juan@gmial.com'), 'juan@gmail.com'));
test('sugiere .com', () => assert.equal(sugerirCorreo('ana@hotmail.con'), 'ana@hotmail.com'));
test('sin sugerencia si está bien', () => assert.equal(sugerirCorreo('juan@gmail.com'), null));
test('sin sugerencia dominio desconocido', () => assert.equal(sugerirCorreo('rrhh@empresa.com.ar'), null));
test('nombre con tilde', () => assert.equal(validarNombre('José María', 'nombre'), null));
test('nombre con número', () => assert.equal(validarNombre('Jos3', 'nombre'), M.soloLetras));
test('clave fuerte', () => assert.equal(validarClave('Clave123!'), null));
test('requisitos clave débil', () => assert.deepEqual(requisitosClave('clave123'),
  { largo: true, mayuscula: false, minuscula: true, numero: true, simbolo: false }));
test('confirmación distinta', () => assert.equal(validarConfirmacion('Clave123!', 'Clave123'), M.claveNoCoincide));
test('login no valida formato ni recorta', () => assert.equal(validarClaveLogin(' x '), null));
test('patente normaliza', () => assert.equal(normalizarPatente(' ab-123 cd '), 'AB123CD'));
test('patente vieja y mercosur', () => { assert.equal(validarPatente('abc123'), null); assert.equal(validarPatente('AB123CD'), null); });
test('patente corta', () => assert.equal(validarPatente('AB12'), M.patenteFormato));
test('kg con punto de miles', () => assert.equal(leerNumero('1.500', { decimales: false }), 1500));
test('m3 con coma', () => assert.equal(leerNumero('12,5', { decimales: true }), 12.5));
test('número inválido', () => assert.equal(leerNumero('12a', { decimales: true }), null));
test('vehículo válido', () => assert.deepEqual(validarVehiculo({ patente: 'AB123CD', marcaModelo: 'Ford Transit',
  tipo: 'Furgón Urbano', capacidadKg: '1500', capacidadM3: '12', estado: 'Disponible' }, { anioActual: 2026 }), {}));
test('vehículo con errores', () => {
  const e = validarVehiculo({ patente: 'X', marcaModelo: '', tipo: 'Moto', capacidadKg: '50', capacidadM3: '0',
    estado: 'Disponible', anio: '1970', kilometraje: '-1', observaciones: 'x'.repeat(301) }, { anioActual: 2026 });
  assert.deepEqual(Object.keys(e).sort(), ['anio','capacidadKg','capacidadM3','kilometraje','marcaModelo','observaciones','patente','tipo']);
});
test('año siguiente permitido', () => assert.equal(validarVehiculo({ ...valido, anio: '2027' }, { anioActual: 2026 }).anio, undefined));
// mensajes.test.js
test('credenciales: mensaje genérico', () => {
  for (const c of ['auth/invalid-credential','auth/wrong-password','auth/user-not-found'])
    assert.equal(mensajeErrorAuth(c), M.loginGenerico);
});
test('sin conexión', () => assert.equal(mensajeErrorAuth('auth/network-request-failed'), M.sinConexion));
test('muchos intentos', () => assert.equal(mensajeErrorAuth('auth/too-many-requests'), M.muchosIntentos));
test('firestore sin permiso', () => assert.equal(mensajeErrorFirestore('permission-denied'), M.sinPermiso));
test('firestore caído', () => assert.equal(mensajeErrorFirestore('unavailable'), M.sinConexion));
// vehiculos-utils.test.js
test('activos excluye fuera de servicio', ...);   // 3 vehículos, 1 Fuera de Servicio → quedan 2
test('busca por patente o modelo sin mayúsculas', ...); // texto 'transit' encuentra 'Ford Transit'
test('formato capacidad', () => assert.equal(formatearCapacidad(1500, 12), '1.500 kg · 12 m³'));
test('foto grande', () => assert.equal(fotoDemasiadoGrande('data:image/jpeg;base64,' + 'A'.repeat(900001)), true));
```

(`valido` es el objeto del test "vehículo válido".)

- [ ] **Step 2: Correr y ver que fallan.** `npm test` → FAIL (`Cannot find module`).
- [ ] **Step 3: Implementar `mensajes.js`.** Textos fijos que se usan en todas las pantallas:

| Clave | Texto |
|---|---|
| `correoVacio` | "Ingresá tu correo" |
| `correoFormato` | "Revisá el correo. Ejemplo: nombre@gmail.com" |
| `nombreVacio` | "Escribí tu nombre" |
| `apellidoVacio` | "Escribí tu apellido" |
| `soloLetras` | "Usá solo letras" |
| `largoNombre` | "Tiene que tener entre 2 y 40 letras" |
| `claveVacia` | "Ingresá tu contraseña" |
| `claveDebil` | "La contraseña no cumple los requisitos" |
| `claveNoCoincide` | "Las contraseñas no coinciden" |
| `loginGenerico` | "No pudimos iniciar sesión. Revisá tu correo y tu contraseña" |
| `sinConexion` | "No pudimos conectarnos. Revisá que tengas internet y probá de nuevo" |
| `muchosIntentos` | "Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo" |
| `servicioCaido` | "El servicio no está disponible ahora. Probá más tarde" |
| `correoEnUso` | "Ya hay una cuenta con ese correo. Probá iniciar sesión" |
| `sinPermiso` | "No tenés permiso. Verificá tu correo y volvé a entrar" |
| `patenteVacia` | "Ingresá la patente" |
| `patenteFormato` | "La patente tiene que ser como ABC123 o AB123CD" |
| `patenteRepetida` | "Ya hay un vehículo con esa patente" |
| `marcaVacia` | "Ingresá la marca y el modelo" |
| `marcaLargo` | "Tiene que tener entre 2 y 100 caracteres" |
| `tipoVacio` | "Elegí el tipo de vehículo" |
| `estadoVacio` | "Elegí el estado" |
| `kgRango` | "La capacidad va de 100 a 40.000 kg" |
| `m3Rango` | "El volumen va de 1 a 100 m³" |
| `anioRango(max)` | `` `El año va de 1980 a ${max}` `` |
| `kmRango` | "El kilometraje va de 0 a 2.000.000 km" |
| `numeroInvalido` | "Escribí solo números" |
| `obsLargo` | "Hasta 300 caracteres" |
| `fotoGrande` | "La foto es muy pesada. Probá con otra" |

`mensajeErrorAuth`: las tres credenciales y `auth/invalid-email` dan `loginGenerico`; red → `sinConexion`; `auth/too-many-requests` → `muchosIntentos`; `auth/email-already-in-use` → `correoEnUso`; cualquier otro → `servicioCaido`. `mensajeErrorFirestore`: `permission-denied` → `sinPermiso`; `unavailable` y `deadline-exceeded` → `sinConexion`; cualquier otro → `servicioCaido`.

- [ ] **Step 4: Implementar `reglas.js`.**
  - `sugerirCorreo` compara el dominio (lo que va después de la @) con `gmail.com`, `hotmail.com`, `outlook.com`, `yahoo.com`, `yahoo.com.ar`, `live.com` y `icloud.com`. Sugiere si la distancia de Levenshtein es ≤ 2 y distinta de 0. Además, si termina en `.con`, `.cmo` o `.co` (solo para los dominios conocidos), lo corrige a `.com`.
  - `leerNumero`:
    - si `decimales` es false, saca los puntos de miles y exige `^\d+$`;
    - si es true, cambia `,` por `.` y exige `^\d+(\.\d+)?$`;
    - un texto vacío devuelve `null`.
  - En `validarVehiculo`, año, km y observaciones son opcionales: si están vacíos, no hay error.
  - Nombre: `^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]+$`, después de `trim()`.
  - Símbolo: cualquier caracter que no sea letra ni número (`/[^A-Za-z0-9]/`).
- [ ] **Step 5: Implementar `utils/vehiculos.js`.** `formatearCapacidad` usa `toLocaleString('es-AR')`. Si el entorno de Node no tiene ICU, formatear los miles a mano con `.`.
- [ ] **Step 6: Correr.** `npm test` → todos PASS.
- [ ] **Step 7: Commit.** `feat: reglas de validación, mensajes y utilidades de vehículos con pruebas`

---

### Task 3: Hook de formulario, campo y modales reutilizables

**Files:**
- Create: `src/validation/useFormulario.js`, `src/components/CampoTexto.js`, `src/components/ModalConfirmar.js`, `src/components/ModalOpciones.js`
- Test: `tests/estado-campo.test.js`

**Interfaces:**
- Consumes: el objeto de errores que devuelven `validarRegistro`, `validarLogin` y `validarVehiculo` (Task 2).
- Produces:
  - `estadoCampo({error, tocado, enviado, valor}): 'error'|'ok'|'neutro'`. Es puro, se exporta desde `useFormulario.js`, y ese archivo **no** importa `react-native`.
  - `useFormulario(inicial: object, validar: (valores) => errores)` devuelve `{ valores, cambiar(campo, valor), tocar(campo), enviar(): boolean, errores /*solo los visibles*/, estado(campo), esValido, reiniciar(nuevos) }`.
  - `<CampoTexto etiqueta icono valor onChangeText onBlur error estado secure? editable? {...TextInputProps} />`. Si `secure` es true, muestra el ojito con su propio estado. Si `editable` es false, el fondo se ve gris.
  - `<ModalConfirmar visible titulo mensaje textoConfirmar peligro? onConfirmar onCancelar />`. Con `peligro`, el botón de confirmar usa `colors.danger`.
  - `<ModalOpciones visible titulo opciones=[{valor, texto, icono?}] seleccionado? onElegir(valor) onCerrar />`.

- [ ] **Step 1: Escribir las pruebas que fallan.**

```js
test('sin tocar no muestra', () => assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: false, valor: '' }), 'neutro'));
test('tocado con error', () => assert.equal(estadoCampo({ error: 'x', tocado: true, enviado: false, valor: 'a' }), 'error'));
test('enviado sin tocar muestra error', () => assert.equal(estadoCampo({ error: 'x', tocado: false, enviado: true, valor: '' }), 'error'));
test('tocado y bien es ok', () => assert.equal(estadoCampo({ error: null, tocado: true, enviado: false, valor: 'a' }), 'ok'));
test('opcional vacío queda neutro', () => assert.equal(estadoCampo({ error: null, tocado: true, enviado: true, valor: '' }), 'neutro'));
```

- [ ] **Step 2: `npm test`** → FAIL.
- [ ] **Step 3: Implementar `estadoCampo` y `useFormulario`.** El hook usa `useState` y `useMemo` de `react`, no de `react-native`.
- [ ] **Step 4: `npm test`** → PASS.
- [ ] **Step 5: Implementar los 3 componentes.**
  - `CampoTexto`:
    - el borde es `colors.border` en estado neutro, `colors.danger` en error y `#2ECC71` en ok;
    - debajo del campo va el texto de error en `colors.danger`, con un ícono `exclamation-circle` de FontAwesome;
    - lleva `accessibilityLabel={etiqueta}` y la zona del ojito mide al menos 48×48.
  - Los modales usan el `Modal` de React Native con `transparent` y `animationType="fade"`, un fondo `rgba(0,0,0,0.5)` y una tarjeta blanca con Poppins.
- [ ] **Step 6: Compilar para Android** → `Exported`.
- [ ] **Step 7: Commit.** `feat: useFormulario, CampoTexto y modales reutilizables`

---

### Task 4: Sesión con verificación de correo

**Files:**
- Create: `src/auth/AuthContext.js`, `screens/VerificarCorreo.js`
- Modify: `src/config/firebaseConfig.js`, `navigation/Navigation.js`

**Interfaces:**
- Produces:
  - `firebaseConfig.js` exporta `db` (`getFirestore(app)`) y pone `auth.languageCode = 'es'`.
  - `AuthContext` y `useAuth()` devuelven `{ usuario: User|null|undefined, verificado: boolean, refrescarUsuario(): Promise<boolean> }`.
  - `refrescarUsuario` hace `await auth.currentUser.reload()`, después `await auth.currentUser.getIdToken(true)` (así Firestore ve `email_verified`) y devuelve `emailVerified`.
  - `Navigation` escucha con `onIdTokenChanged` y guarda `{usuario, verificado: !!usuario?.emailVerified, version}`. El `version` es un número que se incrementa en cada aviso, así la pantalla se vuelve a dibujar aunque Firebase devuelva el mismo objeto de usuario.
  - Grupos de pantallas:
    - sin usuario → `Login` y `SignUp`;
    - usuario sin verificar → `VerificarCorreo`;
    - verificado → `Home`, `Vehiculos` y `FormVehiculo`.

    Los nombres de ruta son exactamente esos. Las pantallas `Vehiculos` y `FormVehiculo` se registran en la Task 7: hasta entonces solo existe `Home` en el grupo verificado.

- [ ] **Step 1: `firebaseConfig.js`.** Agregar `db` y `languageCode`, con comentario `// [S1.01] Firestore para el CRUD de vehículos`.
- [ ] **Step 2: `AuthContext` y `Navigation`.** Los títulos de la barra son: `Verificá tu correo`, `Vehículos`, `Agregar vehículo` o `Editar vehículo` (el título se define con `options` según `route.params?.patente`).
- [ ] **Step 3: `VerificarCorreo.js`.**
  - Texto: "Te mandamos un link a {correo}. Abrilo y después tocá *Ya lo verifiqué*. Si no lo ves, buscá en Spam."
  - **Ya lo verifiqué:** llama a `refrescarUsuario()`. Si devuelve false, muestra debajo del botón, en `colors.danger`: "Todavía no está verificado. Abrí el link del correo y probá de nuevo".
  - **Reenviar el correo:** `sendEmailVerification(auth.currentUser)`. Queda deshabilitado 60 s, con una cuenta regresiva ("Reenviar en 42 s"). Al reenviar muestra "Te lo mandamos de nuevo" en verde. Los errores se muestran con `mensajeErrorAuth`.
  - **Volver al inicio de sesión:** `signOut(auth)`.
  - Las tres acciones muestran la ruedita mientras esperan y no se pueden tocar dos veces.
- [ ] **Step 4: Compilar** → `Exported`.
- [ ] **Step 5: Prueba manual.**
  - Con la cuenta de prueba sin verificar, entrar por el login de hoy: aparece `VerificarCorreo` y no el Home.
  - Verificar desde el link y tocar "Ya lo verifiqué": entra al Home.
- [ ] **Step 6: Commit.** `feat: verificación de correo obligatoria antes de entrar`

---

### Task 5: Registro con errores en el campo, sugerencias y envío del link

**Files:**
- Modify (reescritura): `screens/SignUp.js`

**Interfaces:**
- Consumes: `useFormulario`, `CampoTexto` (Task 3); `validarRegistro`, `sugerirCorreo`, `requisitosClave`, `M`, `mensajeErrorAuth` (Task 2); `auth` (Task 4).
- Produces: crea el usuario con `displayName` = `"Nombre Apellido"` y le manda el link de verificación. La navegación cambia sola a `VerificarCorreo`.

- [ ] **Step 1: Formulario.** Usa `useFormulario({nombre:'', apellido:'', correo:'', clave:'', confirmar:''}, validarRegistro)`.
  - Cada campo lleva `onBlur={() => tocar(campo)}`.
  - El correo usa `keyboardType="email-address"`, `autoCapitalize="none"`, `autoCorrect={false}` y `autoComplete="email"`.
  - Las claves usan `secure` y `autoComplete="new-password"`.
  - Se mantienen el logo, la tarjeta y el arreglo del teclado en Android de Mateo, con sus comentarios `[S1.xx]`.
- [ ] **Step 2: Sugerencia de correo.** Si `sugerirCorreo(valores.correo)` no es null, debajo del campo aparece un texto tocable en `colors.primaryDark`: "¿Quisiste decir **juan@gmail.com**?". Al tocarlo se hace `cambiar('correo', sugerencia)`.
- [ ] **Step 3: Requisitos de la clave.** Debajo del campo de clave, apenas se empieza a escribir, se muestran los 5 requisitos de `requisitosClave`: ✓ en verde (`check-circle`) o ✗ en gris o rojo (`times-circle`). Los textos son "8 caracteres o más", "Una mayúscula", "Una minúscula", "Un número" y "Un símbolo (!, @, #…)".
- [ ] **Step 4: Botón "Crear cuenta".**
  - Está gris (`colors.textLight`) si `!esValido`.
  - `onPress`:
    1. si `!enviar()`, termina ahí (con eso se marcan todos los errores);
    2. si es válido: `createUserWithEmailAndPassword(auth, correo.trim(), clave)`, luego `updateProfile(user, {displayName})` y luego `sendEmailVerification(user)`.
  - Mientras espera dice "Creando cuenta…" con la ruedita.
  - Si hay un error, se muestra en un recuadro rojo arriba del botón con `mensajeErrorAuth(code)`, y el botón vuelve a quedar disponible.
  - Si falla solo `sendEmailVerification`, no se muestra error, porque desde VerificarCorreo se puede reenviar.
  - Se elimina todo `Alert.alert` de esta pantalla.
- [ ] **Step 5: Compilar** → `Exported`.
- [ ] **Step 6: Prueba manual** (ítems 1 a 3 de la lista de la spec, sección 4).
- [ ] **Step 7: Commit.** `feat: registro con errores en el campo, sugerencias de correo y verificación`

---

### Task 6: Login con errores en el campo y "¿Olvidaste tu contraseña?"

**Files:**
- Modify (reescritura): `screens/Login.js`
- Create: `screens/ModalOlvideClave.js`

**Interfaces:**
- Consumes: Tasks 2, 3 y 4.
- Produces: `<ModalOlvideClave visible correoInicial onCerrar />`.

- [ ] **Step 1: Login.** Usa `useFormulario({correo:'', clave:''}, validarLogin)`.
  - El correo lleva `autoComplete="email"` y la clave `autoComplete="current-password"`.
  - El error de Firebase va en un recuadro arriba del botón, con `mensajeErrorAuth`.
  - El botón muestra "Iniciando sesión…" mientras espera.
  - Se eliminan los `Alert.alert`.
  - Si el usuario no está verificado, entra igual y la navegación lo manda a `VerificarCorreo`.
  - El título es "¡Bienvenido a Mudanzas Salta!" y el subtítulo "Ingresá tu correo y tu contraseña para continuar".
- [ ] **Step 2: Link "¿Olvidaste tu contraseña?".** Va debajo del campo de clave, alineado a la derecha, en `colors.primaryDark`, y abre el modal con el correo ya escrito.
- [ ] **Step 3: `ModalOlvideClave`.**
  - Tiene un `CampoTexto` de correo validado con `validarCorreo`.
  - El botón "Mandar link" llama a `sendPasswordResetEmail(auth, correo.trim())`.
  - Ante éxito **o** `auth/user-not-found`, muestra en verde: "Si el correo tiene una cuenta, te llega un link para cambiar la clave".
  - Ante un error de red, muestra `M.sinConexion`.
  - Tiene un botón "Cerrar".
- [ ] **Step 4: Compilar** → `Exported`.
- [ ] **Step 5: Prueba manual** (ítems 6 y 7 de la spec).
- [ ] **Step 6: Commit.** `feat: login con errores en el campo y recuperación de contraseña`

---

### Task 7: Servicio de vehículos, fotos y la lista

**Files:**
- Create: `src/services/vehiculos.js`, `src/services/fotos.js`, `screens/Vehiculos.js`
- Modify: `screens/Home.js` (botón), `navigation/Navigation.js` (registrar `Vehiculos` y `FormVehiculo`; `FormVehiculo` como un archivo provisorio que muestra "En construcción" hasta la Task 8)

**Interfaces:**
- Consumes: `db` (Task 4); `filtrarVehiculos`, `formatearCapacidad`, `fotoDemasiadoGrande`, `mensajeErrorFirestore` (Task 2); `ModalConfirmar` (Task 3).
- Produces:
  - `vehiculos.js`:
    - `escucharVehiculos(onDatos: (Vehiculo[]) => void, onError: (code) => void): () => void` usa `onSnapshot` con `orderBy('patente')`;
    - `crearVehiculo(v: Vehiculo): Promise<void>` usa `runTransaction`: si ya existe `vehiculos/{patente}`, lanza un `Error` con `code = 'patente-repetida'`; si no, `set` con `creadoEn` y `actualizadoEn` en `serverTimestamp()`;
    - `actualizarVehiculo(patente, cambios)` hace `updateDoc` sin la patente, con `actualizadoEn`;
    - `darDeBajaVehiculo(patente)` pone el estado en `Fuera de Servicio`;
    - `reactivarVehiculo(patente)` lo vuelve a `Disponible`.
  - `fotos.js`: `elegirFoto(origen: 'camara'|'galeria'): Promise<string|null>`.
    - Devuelve `null` si el usuario cancela.
    - Pide el permiso que corresponde. Si no lo dan, lanza un `Error` con `code = 'sin-permiso'`.
    - Abre ImagePicker con `allowsEditing: true`, `aspect: [4, 3]` y `mediaTypes: ['images']`.
    - Achica con la API actual de `expo-image-manipulator` (ancho 800, `compress: 0.6`, JPEG, `base64: true`).
    - Devuelve `data:image/jpeg;base64,...`. Si `fotoDemasiadoGrande` da true, lanza un `Error` con `code = 'foto-grande'`.
  - Rutas: `navigation.navigate('FormVehiculo')` para agregar y `navigation.navigate('FormVehiculo', { patente })` para editar.

- [ ] **Step 1: `vehiculos.js` y `fotos.js`**, según las interfaces. Cada función lleva un comentario corto de qué hace.
- [ ] **Step 2: Home.** Agregar un botón naranja grande "Gestionar vehículos" (ícono `truck`) arriba del botón de cerrar sesión, que lleve a `Vehiculos`.
- [ ] **Step 3: `Vehiculos.js`.**
  - Arriba, un buscador (CampoTexto sin error, ícono `search`).
  - Filtros en chips horizontales: Activos (por defecto), Disponible, En viaje, Mantenimiento y Fuera de servicio. El chip activo se ve naranja con texto blanco.
  - Un `FlatList` de tarjetas, cada una con:
    - la foto de 64×64 (o el ícono `truck` si no tiene);
    - la patente en Poppins negrita;
    - "marca · tipo";
    - `formatearCapacidad`;
    - una etiqueta de estado con texto y color: Disponible `#2ECC71`, En Viaje `colors.primary`, En Mantenimiento `colors.warning`, Fuera de Servicio `colors.danger`.
  - Botones de cada tarjeta: **Editar** y **Dar de baja**. Si el vehículo está fuera de servicio, muestra **Reactivar** en lugar de "Dar de baja".
  - Un botón flotante "+ Agregar".
  - Si la lista está vacía: "Todavía no hay vehículos. Tocá *Agregar* para cargar el primero". Si hay vehículos pero el filtro no encuentra ninguno: "No hay vehículos que coincidan".
  - Si falla la escucha, se muestra `mensajeErrorFirestore` en un recuadro.
  - Mientras carga por primera vez, la ruedita.
- [ ] **Step 4: Baja y reactivación** con `ModalConfirmar`:
  - **Baja** (`peligro`): "¿Dar de baja el {patente}? Va a quedar como *Fuera de servicio*. No se borra: lo podés reactivar después".
  - **Reactivar:** "¿Reactivar el {patente}? Va a quedar *Disponible*".
- [ ] **Step 5: Aviso verde.** Si llega `route.params?.aviso` (lo manda FormVehiculo), se muestra arriba en verde durante 3 s y después se limpia con `navigation.setParams({ aviso: undefined })`.
- [ ] **Step 6: Compilar** → `Exported`.
- [ ] **Step 7: Prueba manual.** Agregar un documento a mano desde la consola de Firebase (id `AB123CD` con los campos de la spec): aparece en la lista sin recargar; la baja y la reactivación funcionan.
- [ ] **Step 8: Commit.** `feat: lista de vehículos en tiempo real con baja lógica y reactivación`

---

### Task 8: Formulario de vehículo (agregar y editar) con foto

**Files:**
- Create (reemplaza al provisorio): `screens/FormVehiculo.js`

**Interfaces:**
- Consumes: Tasks 2, 3 y 7 (`crearVehiculo`, `actualizarVehiculo`, `elegirFoto`, `ModalOpciones`, `ModalConfirmar`, `validarVehiculo`, `normalizarPatente`, `leerNumero`, `TIPOS_VEHICULO`, `ESTADOS_VEHICULO`).
- Produces: al guardar, `navigation.navigate('Vehiculos', { aviso: 'Vehículo guardado' })`.

- [ ] **Step 1: Cargar los datos.**
  - En modo editar (`route.params.patente`), se lee el documento una vez con `getDoc` y se llena el formulario (los números pasados a texto).
  - En modo agregar, el estado arranca en `Disponible`.
  - Mientras carga, la ruedita.
- [ ] **Step 2: Campos.** Usa `useFormulario` con `(v) => validarVehiculo(v, { anioActual: new Date().getFullYear() })`.
  - **Patente:** `autoCapitalize="characters"`. Al escribir se aplica `normalizarPatente`. En modo editar va con `editable={false}` y la nota "La patente no se puede cambiar".
  - **Tipo y Estado:** son "campos" tocables que abren un `ModalOpciones`. Estado **sin** la opción `Fuera de Servicio`.
  - **Capacidades, año y km:** `keyboardType="numeric"`.
  - **Observaciones:** multilínea, con contador "123/300".
- [ ] **Step 3: Foto.** Arriba va un cuadro de 4:3. Si no hay foto, muestra el ícono `camera` y "Agregar foto". Al tocarlo se abre un `ModalOpciones`:
  - Sacar foto (`camera`).
  - Elegir de la galería (`image`).
  - Quitar foto (`trash`, solo si hay foto).

  Para cerrar el modal se toca afuera o la X: `ModalOpciones` ya trae su botón de cerrar. Si `elegirFoto` lanza un error:
  - `sin-permiso`: muestra "Necesitamos permiso para usar la cámara o la galería. Activalo en la configuración del celular" debajo del cuadro;
  - `foto-grande`: muestra `M.fotoGrande`.
- [ ] **Step 4: Guardar.**
  - Gris si no es válido; "Guardando…" mientras espera.
  - Arma el `Vehiculo` con los números de `leerNumero`. Los opcionales vacíos **no** se mandan, y al editar se mandan como `deleteField()`.
  - Agregar llama a `crearVehiculo`; editar llama a `actualizarVehiculo`.
  - Si el error es `patente-repetida`, el mensaje (`M.patenteRepetida`) va **debajo del campo patente**. Cualquier otro error va en un recuadro, con `mensajeErrorFirestore`. En los dos casos el formulario no se borra.
- [ ] **Step 5: Salir sin guardar.** Con `navigation.addListener('beforeRemove', …)`: si hay cambios sin guardar (los valores son distintos de los iniciales) y no se está guardando, se frena la salida y se abre un `ModalConfirmar` (`peligro`): "¿Salir sin guardar? Vas a perder los cambios". Al confirmar se ejecuta la acción que se había frenado.
- [ ] **Step 6: Compilar** → `Exported`.
- [ ] **Step 7: Prueba manual** (ítems 8 a 12 de la spec).
- [ ] **Step 8: Commit.** `feat: formulario de vehículo con foto, modales y validación`

---

### Task 9: Cierre, comentarios del Scrum y entrega

**Files:**
- Modify: `README.md` (sección nueva "CRUD de vehículos (Firestore)")
- Create: `docs/PRUEBA_MANUAL.md` (la lista para tildar de la spec, sección 4)

- [ ] **Step 1: Revisión general.**
  - `grep -rn "Alert.alert" screens/` deja solo el de confirmar el cierre de sesión en Home.
  - `grep -rn "Ingresa \|Revisa \|tienes\|Regístrate" screens/ src/` no encuentra nada.
- [ ] **Step 2: README.** Explicar:
  - cómo crear Firestore y las reglas (copiar la sección 5 de la spec);
  - `npm test`;
  - que `.env` apunta al proyecto de Mario y que `.env.mateo.local` es el de Mateo.
- [ ] **Step 3: Pruebas y compilación.** `npm test` (todo PASS) y compilar para Android (`Exported`).
- [ ] **Step 4: Commit.** `docs: README y lista de prueba manual`
- [ ] **Step 5: El .zip.** Armar `C:\mudanza movil\mudanzas-crud-vehiculos.zip` con `git archive --format=zip -o ..\mudanzas-crud-vehiculos.zip crud-vehiculos`. Así quedan afuera `node_modules`, `.env` y `.env.mateo.local`. Verificar con `unzip -l` que no estén.
