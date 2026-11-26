# Prueba manual en el celular (Expo Go)

Arrancar con `npx.cmd expo start -c` y escanear el QR. Tildá cada punto cuando funcione.

## Registro y login

- [ ] Tocar **Crear cuenta** con todo vacío: cada campo muestra su error debajo, en rojo, y el botón queda gris.
- [ ] Escribir un correo como `nombre@gmial.com`: aparece **"¿Quisiste decir nombre@gmail.com?"** y al tocarlo se corrige.
- [ ] Escribir una clave débil: la lista de requisitos marca en verde lo que cumple y en rojo/gris lo que falta.
- [ ] Registrarse con datos bien: llega el correo de verificación y la app muestra **"Verificá tu correo"**.
- [ ] Tocar **Ya lo verifiqué** sin haber abierto el link: avisa que todavía falta.
- [ ] Abrir el link del correo y tocar **Ya lo verifiqué**: entra al Inicio y saluda con tu nombre.
- [ ] **Reenviar el correo**: espera 60 segundos entre envíos.
- [ ] Cerrar sesión (modal de confirmación) e iniciar sesión con una clave mal: aparece "No pudimos iniciar sesión. Revisá tu correo y tu contraseña".
- [ ] **¿Olvidaste tu contraseña?**: llega el correo para cambiar la clave.
- [ ] El teclado no tapa los campos en ninguna pantalla.

## Vehículos

- [ ] Inicio → **Gestionar vehículos**: la primera vez dice "Todavía no hay vehículos".
- [ ] **Agregar** con todo vacío: errores debajo de cada campo y el botón gris.
- [ ] Agregar un vehículo con **foto de la cámara** (pide permiso la primera vez).
- [ ] Agregar otro con **foto de la galería**.
- [ ] Escribir la patente como `ab-123 cd`: queda `AB123CD`.
- [ ] Repetir una patente que ya existe: avisa "Ya hay un vehículo con esa patente" debajo del campo.
- [ ] Capacidad `1.500` kg y volumen `12,5` m³ se aceptan; `50` kg da error de rango.
- [ ] **Editar**: la patente está bloqueada; cambiar algo y guardar → aviso verde "Cambios guardados".
- [ ] Editar, cambiar algo y tocar la flecha de volver: pregunta **"¿Salir sin guardar?"**.
- [ ] **Dar de baja**: pide confirmación; el vehículo desaparece de "Activos" y aparece en "Fuera de servicio".
- [ ] **Reactivar** desde "Fuera de servicio": vuelve a "Disponible".
- [ ] Buscar por patente o por modelo (sin importar mayúsculas).
- [ ] Con dos celulares: lo que agrega uno aparece solo en el otro.
- [ ] Agregar un vehículo, guardar y después tocar **atrás**: tiene que ir al Inicio (no volver al formulario).
- [ ] Con **modo avión**: editar o dar de baja → a los 10 segundos avisa "No hay conexión. El cambio se guarda solo cuando vuelvas a tener internet" y la pantalla no queda trabada. Al sacar el modo avión, el cambio aparece.
- [ ] Con **modo avión**: agregar un vehículo → avisa que no hay conexión y el formulario no se borra.
