# Diseño de la app móvil – CRUD de Vehículos

**Mudanzas y Fletes Salta · Grupo 5 · Desarrollo Móvil.** Documento de diseño acordado el 28/10/2026, antes de programar.

## 0. Resumen

**Qué pide el profe (consigna):**

1. Un **CRUD** (agregar, ver, modificar y dar de baja) de **una tabla sin claves foráneas (FK)**.
2. Los datos se guardan en **Firestore** (base de datos de Firebase).
3. Fotos con **ImagePicker** (galería o cámara).
4. **Modal obligatorio** cuando corresponda.
5. **Validación de campos** bien hecha.
6. **Verificación por correo** (link) al registrarse.

**Correcciones de la exposición anterior:**

- Que el error aparezca **debajo del campo que está mal** y **en otro color**, no en una alerta.
- Que **no se pueda registrar** hasta que los campos estén bien completados.
- Que aparezcan **sugerencias** en el campo del correo.

**Decisiones que tomamos:**

| Tema | Decisión |
|---|---|
| Tabla del CRUD | **Vehículos**, sin el campo "chofer habitual" (ese campo es una FK a Usuarios). Así cumple la consigna. |
| Dónde van las fotos | **Dentro de Firestore**, achicadas y guardadas como texto (base64). Firebase Storage pide tarjeta de crédito (plan Blaze). |
| Carpeta de trabajo | `C:\mudanza movil\mudanzas-login`, uniendo los comentarios del Scrum y los arreglos de Mario. |
| "¿Olvidaste tu contraseña?" | **Sí**, en un modal. Lo recomienda el PDF del profe. |
| Quién usa el CRUD | Cualquier usuario con el **correo verificado**. Los roles quedan para más adelante. |
| Base de datos | Todo en Firebase. **No** se conecta con Django ni con MySQL en esta etapa. |
| Tono de los textos | Voseo en toda la app ("Ingresá", "Revisá"), siempre igual. |

## 1. Cómo se organiza la app

**Pantallas:**

```
Sin sesión:
  Login  ─────►  Registro
    │               │ (al crear la cuenta)
    │               ▼
    └────────►  Verificá tu correo   (también si entrás sin verificar)

Con sesión y correo verificado:
  Inicio ──► Vehículos (lista)
               ├─► Agregar / Editar vehículo (formulario + foto)
               └─► Modales: foto, tipo, estado, confirmar baja, salir sin guardar
```

**Archivos nuevos:** separamos reglas, mensajes y pantallas, como pide el PDF "Módulo de inicio de sesión".

| Archivo | Para qué sirve |
|---|---|
| `src/validation/reglas.js` | Las reglas: correo, clave, patente, capacidades, sugerencias de correo |
| `src/validation/mensajes.js` | Todos los textos de error en un solo lugar |
| `src/components/CampoTexto.js` | Campo reutilizable: etiqueta, ícono, borde rojo o verde y error debajo |
| `src/services/vehiculos.js` | Lo único que habla con Firestore: listar, agregar, editar, dar de baja, reactivar |
| `screens/VerificarCorreo.js` | Pantalla "Te mandamos un link" |
| `screens/Vehiculos.js` | Lista de vehículos |
| `screens/FormVehiculo.js` | Agregar y editar (el mismo formulario) |
| `tests/reglas.test.js` | Pruebas automáticas de las reglas |

**Cómo se guarda en Firestore:** una colección `vehiculos`. Cada vehículo es un documento cuyo **id es la patente**, así no se puede repetir.

| Campo | Tipo | Regla |
|---|---|---|
| `patente` | texto | Obligatoria. Vieja (AAA123) o Mercosur (AA123BB). No se cambia después. |
| `marcaModelo` | texto | Obligatorio, de 2 a 100 caracteres |
| `tipo` | texto | Lista cerrada: Utilitario Mediano, Furgón Urbano, Camión Liviano, Camión Pesado |
| `capacidadKg` | número | Obligatorio, de 100 a 40.000 |
| `capacidadM3` | número | Obligatorio, de 1 a 100 |
| `estado` | texto | Disponible, En Viaje, En Mantenimiento o Fuera de Servicio |
| `anio` | número | Opcional, de 1980 al año que viene |
| `kilometraje` | número | Opcional, de 0 a 2.000.000 |
| `observaciones` | texto | Opcional, hasta 300 caracteres |
| `foto` | texto | Opcional. Foto achicada (~800 px) en base64 |
| `creadoEn` / `actualizadoEn` | fecha | Automáticas |

Los rangos y la lista de tipos y estados son **los mismos que usa el sistema web** (`vehiculos/forms.py`).

## 2. Login y registro

### Cómo se muestran los errores (en las dos pantallas)

- **Nada de alertas que saltan.** El error aparece **debajo del campo**, en rojo y con un ícono, y el borde del campo se pone **rojo**. Cuando se corrige, el borde se pone **verde**.
- **Cuándo se muestra:**
  - Mientras escribís, no; recién estás empezando.
  - Cuando salís del campo, o cuando tocás el botón, sí.
  - Una vez marcado, se actualiza mientras lo corregís.
- Los errores de Firebase (por ejemplo, la clave incorrecta) van en un **recuadro rojo arriba del botón**.
- Nunca se avisa solo con color: siempre hay un texto, porque el PDF lo pide por accesibilidad.

### Registro

| Campo | Regla | Mensaje de ejemplo |
|---|---|---|
| Nombre / Apellido | Obligatorio; solo letras, espacios y tildes; de 2 a 40 | "Escribí tu nombre" / "Usá solo letras" |
| Correo | Obligatorio; formato con la regex del PDF del profe | "Revisá el correo. Ejemplo: nombre@gmail.com" |
| Contraseña | Igual que la web: 8 o más caracteres, con mayúscula, minúscula, número y símbolo | Lista que se tilda en verde mientras escribís |
| Confirmar contraseña | Igual a la contraseña | "Las contraseñas no coinciden" |

- **Sugerencias de correo:** si escribís `juan@gmial.com` aparece "¿Quisiste decir juan@gmail.com?", y al tocarlo se corrige. Cubre gmail, hotmail, outlook, yahoo y `.con` en vez de `.com`.
- **Botón "Crear cuenta":** está gris hasta que todo esté bien. Si lo tocás estando gris, **no** crea la cuenta y marca en rojo todos los campos que faltan.
- Mientras se crea la cuenta: "Creando cuenta…" con la ruedita. No se puede tocar dos veces.

### Verificación por correo (nuevo)

1. Al crear la cuenta, se guarda el nombre y Firebase **manda un link al correo** (`sendEmailVerification`).
2. La app muestra **"Verificá tu correo"**: "Te mandamos un link a juan@gmail.com. Abrilo y después tocá *Ya lo verifiqué*".
3. Esa pantalla tiene 3 botones:
   - **Ya lo verifiqué:** vuelve a consultar a Firebase. Si está verificado, entrás al Inicio; si no, avisa que todavía falta.
   - **Reenviar el correo:** con 60 segundos de espera entre envíos.
   - **Volver al inicio de sesión:** cierra la sesión.
4. Si alguien sin verificar inicia sesión, cae en esa misma pantalla. **Al Inicio no entra nadie sin verificar.**

### Login

- Errores debajo del campo, igual que en el registro. **No** se piden las reglas de la clave, porque el PDF dice que eso es solo para el registro.
- Si el correo o la clave están mal, hay un **solo** mensaje: "No pudimos iniciar sesión. Revisá tu correo y tu contraseña". No se revela cuál de los dos falló.
- Mensajes aparte para "sin internet" y "demasiados intentos".
- El botón muestra "Iniciando sesión…" con la ruedita.
- **"¿Olvidaste tu contraseña?":** abre un **modal** que pide el correo y Firebase manda un link para cambiar la clave. El mensaje es siempre el mismo: "Si el correo tiene una cuenta, te llega un link para cambiar la clave".

## 3. CRUD de vehículos

Al Inicio se le agrega un botón grande: **"Gestionar vehículos"**.

### Lista (Ver)

```
┌─────────────────────────────────┐
│ 🔍 Buscar por patente o modelo  │
│ [Activos] [Disponible] [En viaje]
│ [Mantenimiento] [Fuera de servicio]
├─────────────────────────────────┤
│ [foto]  AB123CD     🟢 Disponible
│         Ford Transit · Furgón Urbano
│         1.500 kg · 12 m³
│           [Editar] [Dar de baja]
└─────────────────────────────────┘
                       ( + Agregar )
```

- Se actualiza **en tiempo real**: lo que agrega un compañero aparece en tu celular sin recargar.
- Por defecto muestra los **activos**, o sea, todo menos "Fuera de servicio".
- Cada estado tiene su color, siempre con su texto.
- Si no hay vehículos: "Todavía no hay vehículos. Tocá *Agregar* para cargar el primero".

### Formulario (Agregar y Modificar)

| Campo | Cómo funciona |
|---|---|
| **Foto** | Al tocar el cuadro se abre un **modal**: Sacar foto, Elegir de la galería, Quitar foto o Cancelar. Pide permiso a la cámara y la galería, y si no lo das, explica por qué hace falta. La foto se recorta y se achica sola. Es opcional. |
| **Patente** | Se pasa a mayúsculas sola. Acepta la patente vieja y la Mercosur. **Al editar no se puede cambiar.** Si ya existe: "Ya hay un vehículo con la patente AB123CD". |
| **Marca y modelo** | Obligatorio. |
| **Tipo** | Se elige de un **modal** con la lista de 4 tipos. |
| **Estado** | Se elige de un **modal**. Al agregar arranca en "Disponible". "Fuera de servicio" no aparece acá: para eso está la baja. |
| **Capacidad kg / m³** | Obligatorias, con teclado numérico y los rangos de la tabla. |
| **Año, kilometraje, observaciones** | Opcionales, con sus rangos. |

- **Guardar:** gris hasta que todo esté bien; muestra "Guardando…" mientras guarda.
- Si tocás "volver" con cambios sin guardar, un **modal** pregunta "¿Salir sin guardar?".
- Al guardar, volvés a la lista con un aviso verde: "Vehículo guardado".

### Dar de baja y reactivar

- **Dar de baja** abre un **modal** de confirmación: "¿Dar de baja el AB123CD? Va a quedar como *Fuera de servicio*. No se borra: lo podés reactivar después". Es una **baja lógica**, igual que en la web.
- Los vehículos fuera de servicio tienen el botón **Reactivar**, que los vuelve a "Disponible" (también se confirma con un modal).

### Los 6 modales

1. Elegir foto.
2. Elegir tipo.
3. Elegir estado.
4. Confirmar baja o reactivación.
5. Salir sin guardar.
6. ¿Olvidaste tu contraseña?

## 4. Cómo lo probamos

### Pruebas automáticas

Las reglas están en `src/validation/reglas.js`, sin pantallas adentro, así que se pueden probar en la compu sin el celular:

```
node --test tests/
```

Algunos casos:

- `juan@gmail.com` es válido; `juan@gmail` y `juan gmail.com` no.
- `juan@gmial.com` sugiere `juan@gmail.com`.
- `Clave123!` cumple; `clave123` no (le faltan la mayúscula y el símbolo).
- `AB123CD` y `ABC123` son válidas; `AB12` no.
- 50 kg está fuera de rango; 1.500 kg está bien.

Además, después de cada parte se revisa que la app compile para Android.

### Prueba a mano en el celular (Expo Go)

- ☐ Registrarse con datos mal: cada error aparece debajo de su campo y el botón queda gris.
- ☐ Escribir `@gmial.com`: aparece la sugerencia y al tocarla se corrige.
- ☐ Registrarse bien: llega el correo y la app muestra "Verificá tu correo".
- ☐ Tocar "Ya lo verifiqué" sin haber abierto el link: avisa que falta.
- ☐ Abrir el link y tocar "Ya lo verifiqué": entra al Inicio.
- ☐ Iniciar sesión con una clave mal: aparece el mensaje genérico.
- ☐ Usar "¿Olvidaste tu contraseña?": llega el correo.
- ☐ Agregar un vehículo con foto de la cámara, y otro con foto de la galería.
- ☐ Repetir una patente: avisa que ya existe.
- ☐ Editar un vehículo: la patente no se puede cambiar.
- ☐ Dar de baja: aparece en "Fuera de servicio"; reactivarlo.
- ☐ Con dos celulares: lo que agrega uno aparece en el otro.

## 5. Lo que tiene que hacer quien maneje Firebase (Mateo)

Sin el paso 1 el CRUD no funciona. El login y el registro sí, porque no usan Firestore.

1. En la consola de Firebase: **Firestore Database → Crear base de datos**. Elegir la ubicación `southamerica-east1` (São Paulo) y arrancar en **modo de producción**.
2. En **Firestore → Reglas**, pegar esto y tocar **Publicar**. Solo deja leer y escribir vehículos a usuarios con sesión iniciada y el correo verificado:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /vehiculos/{patente} {
      allow read, write: if request.auth != null
                         && request.auth.token.email_verified == true;
    }
  }
}
```

3. En **Authentication → Método de acceso**, revisar que esté activado **Correo electrónico/contraseña** (ya lo está).
4. Opcional: en **Authentication → Plantillas**, poner el correo de verificación en español.

## 6. Cómo se entrega

- Todo se programa en `C:\mudanza movil\mudanzas-login`.
- Al terminar queda **un commit** en esa carpeta y **un .zip** del proyecto, sin `node_modules` ni `.env`, para pasárselo a Mateo.
- Librerías nuevas que se instalan: `expo-image-picker` (fotos) y `expo-image-manipulator` (achicar fotos). Firestore ya viene dentro de `firebase`.

## 7. Fuera de esta etapa

- Roles y permisos (en la web, solo el administrador gestiona vehículos).
- El campo "chofer habitual" (es una FK).
- Conectar la app con Django y MySQL.
- Pedidos, servicios y el resto del sistema.
