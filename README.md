# Sudoku Pro 🎲

Sudoku web completo con **tableros aleatorios de solución única**, cuentas de usuario,
puntuaciones por tiempo, logros, perfil de jugador y panel de administración.

- Servidor **Node.js + Express** con **SQLite** integrado (`node:sqlite`, sin dependencias nativas).
- Interfaz **responsive** en HTML, CSS y JavaScript puro (sin frameworks).
- **25 tests automáticos** con el runner nativo de Node.
- El servidor es la autoridad: genera el tablero, guarda la solución y valida cada jugada.
  La solución nunca se envía al cliente hasta que la partida termina o se resuelve.

---

## Funcionalidades

### Juego
- Tablero 9×9 generado en el servidor en cada partida, con **solución única verificada**.
- Cuatro dificultades: **Fácil, Medio, Difícil y Experto**.
- Validación de jugadas en el servidor; nunca se repite un número en fila, columna o caja 3×3.
- Resaltado de errores (se puede desactivar), fila/columna/caja resaltadas y números iguales.
- Cronómetro en tiempo real y contador de errores.
- **3 pistas por partida** (cada pista rellena una celda correcta).
- **Deshacer**, borrar celda y teclado completo (números, flechas, Retroceso/Suprimir).
- Botón **Resolver**: completa el tablero automáticamente, pero la partida no otorga puntos.
- Pantalla de victoria con desglose de puntos.

### Cuentas y perfil
- Registro e inicio de sesión con validaciones (usuario, correo, contraseña).
- Sesiones con cookie `HttpOnly` y token hasheado en la base de datos.
- Perfil con: puntos totales, partidas jugadas/ganadas, mejor puntaje, mejor tiempo,
  partidas perfectas, estadísticas por dificultad e historial reciente.
- **8 logros** desbloqueables (primera victoria, constancia, impecable, contrarreloj,
  todas las dificultades, coleccionista y leyenda).

### Administración (solo rol `admin`)
- Estadísticas globales del juego.
- Búsqueda de usuarios por usuario, nombre o correo.
- **CRUD completo de cuentas**: crear, editar, cambiar contraseña, asignar rol,
  bloquear/desbloquear y eliminar.
- Protecciones: un administrador no puede quitarse el rol, bloquearse ni eliminarse
  a sí mismo, y nunca se puede dejar el sistema sin administradores.
- Las cuentas bloqueadas no pueden iniciar sesión y sus sesiones se invalidan.

---

## Puntuación

```
puntos = max(0, base + bonus_tiempo − errores × 10 − pistas × 15)
bonus_tiempo = round(base × (1 − segundos / 900))   // 0 si se tarda 15 min o más
```

| Dificultad | Base |
|------------|------|
| Fácil      | 100  |
| Medio      | 200  |
| Difícil    | 300  |
| Experto    | 400  |

- El tiempo se calcula **en el servidor** desde que se crea la partida.
- Cada error resta 10 puntos; cada pista, 15.
- Resolver automáticamente otorga **0 puntos**.
- La puntuación mínima es 0.

---

## Requisitos

- **Node.js 22.5 o superior** (recomendado Node 24), por el módulo `node:sqlite`.
- npm.

## Instalación y uso

```bash
npm install
npm start
```

Abre <http://localhost:3000>.

> Si el puerto 3000 está ocupado (`EADDRINUSE`), arranca en otro puerto:
> PowerShell: `$env:PORT=3100; npm start` · Bash: `PORT=3100 npm start`.
> Después abre <http://localhost:3100>.

Para desarrollo con recarga automática al guardar:

```bash
npm run dev
```

La base de datos se crea sola en `data/sudoku.db` la primera vez que arranca el servidor.

### Cuenta de administrador inicial

Si no existe ningún administrador, al arrancar se crea uno con estos datos:

| Campo      | Valor               |
|------------|---------------------|
| Usuario    | `admin`             |
| Correo     | `admin@sudoku.local`|
| Contraseña | `Admin1234`         |

> ⚠️ **Cambia la contraseña** desde el panel de administración después del primer inicio.
> También puedes definir otro administrador inicial con variables de entorno **antes del
> primer arranque** (si ya existe un admin, no se vuelve a crear).

### Variables de entorno

| Variable            | Por defecto                | Descripción |
|---------------------|----------------------------|-------------|
| `PORT`              | `3000`                     | Puerto HTTP. |
| `DB_PATH`           | `data/sudoku.db`           | Ruta del archivo SQLite. |
| `ADMIN_USERNAME`    | `admin`                    | Usuario del admin inicial. |
| `ADMIN_EMAIL`       | `admin@sudoku.local`       | Correo del admin inicial. |
| `ADMIN_PASSWORD`    | `Admin1234`                | Contraseña del admin inicial. |
| `ADMIN_NAME`        | `Administrador`            | Nombre visible del admin inicial. |
| `SESSION_TTL_MS`    | 7 días                     | Duración de la sesión en milisegundos. |
| `COOKIE_SECURE`     | `0`                        | `1` para cookies `Secure` (requiere HTTPS). |

Ejemplo en PowerShell:

```powershell
$env:ADMIN_PASSWORD="UnaClaveMuySegura123"; npm start
```

---

## Tests

```bash
npm test
```

Se ejecutan **25 tests** con `node:test` (sin frameworks externos):

- `tests/sudoku.test.js`: validez del generador, aleatoriedad, solución única,
  solver, conflictos y conversión de tableros.
- `tests/scoring.test.js`: fórmula de puntos, bonus por tiempo, penalizaciones,
  mínimos y validación de dificultades.
- `tests/api.test.js`: registro, validaciones, login/logout, sesiones, partida completa,
  pistas, victoria, resolver automático, permisos de administración, CRUD, bloqueo de
  cuentas y protecciones del propio administrador.

Los tests de API usan una base de datos **en memoria** y un servidor en un puerto
aleatorio, por lo que no tocan tus datos reales.

Resultado esperado: `pass 25`, `fail 0`.

---

## Estructura del proyecto

```
.
├── public/
│   ├── index.html        # Interfaz (SPA con vistas de acceso, juego, perfil y admin)
│   ├── styles.css        # Estilos responsive
│   └── app.js            # Lógica del cliente y llamadas a la API
├── src/
│   ├── app.js            # Fábrica de la aplicación Express
│   ├── server.js         # Arranque del servidor y configuración
│   ├── db.js             # Esquema SQLite y admin inicial
│   ├── auth.js           # Sesiones, cookies y middlewares de autorización
│   ├── sudoku.js         # Generador, solver y detección de conflictos
│   ├── scoring.js        # Fórmula de puntuación
│   ├── validation.js     # Validación de cuentas
│   ├── errors.js         # Errores de API
│   └── routes/
│       ├── auth.js       # /api/auth
│       ├── games.js      # /api/games
│       ├── profile.js    # /api/profile
│       └── admin.js      # /api/admin
├── tests/                # Tests automáticos
├── data/                 # Base de datos local (ignorada por git)
└── package.json
```

---

## API resumida

Todas las rutas devuelven JSON. Las rutas protegidas usan la cookie de sesión.

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Crear cuenta e iniciar sesión. |
| POST | `/api/auth/login` | Iniciar sesión con usuario o correo. |
| POST | `/api/auth/logout` | Cerrar sesión. |
| GET  | `/api/auth/me` | Usuario actual y puntos totales. |
| POST | `/api/games` | Crear partida (`{ difficulty }`). |
| GET  | `/api/games` | Historial de partidas del usuario. |
| POST | `/api/games/:id/move` | Registrar jugada (`{ row, col, value }`). |
| POST | `/api/games/:id/hint` | Pedir pista (opcional `{ row, col }`). |
| POST | `/api/games/:id/solve` | Resolver automáticamente (0 puntos). |
| POST | `/api/games/:id/finish` | Validar y cerrar la partida. |
| GET  | `/api/profile` | Estadísticas, logros e historial. |
| GET  | `/api/admin/stats` | Estadísticas globales (admin). |
| GET  | `/api/admin/users?q=` | Buscar/listar usuarios (admin). |
| POST | `/api/admin/users` | Crear usuario (admin). |
| PUT  | `/api/admin/users/:id` | Editar usuario (admin). |
| DELETE | `/api/admin/users/:id` | Eliminar usuario (admin). |

---

## Seguridad

- Contraseñas con **bcrypt** (nunca se guardan en texto plano).
- Tokens de sesión aleatorios; en la base de datos solo se guarda su **hash SHA-256**.
- Cookies `HttpOnly` y `SameSite=Lax`; marca `Secure` con `COOKIE_SECURE=1` en HTTPS.
- Consultas SQL siempre parametrizadas.
- Validación y autorización en el servidor; el cliente no decide la solución ni los puntos.
- Protección contra administradores que se eliminan o degradan a sí mismos.
- `data/`, `.env` y `node_modules/` están excluidos de git.

Para producción se recomienda además: HTTPS, un proxy inverso (Nginx/Caddy),
copias de seguridad de `data/sudoku.db` y definir `ADMIN_PASSWORD` antes del primer arranque.

---

## Publicar en GitHub

El proyecto ya incluye `.gitignore`, así que la base de datos local y las dependencias
no se subirán. Desde la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Sudoku Pro: juego completo con cuentas, admin y tests"
git branch -M main
```

Después crea un repositorio vacío en <https://github.com/new> (sin README ni licencia)
y conecta y sube:

```bash
git remote add origin https://github.com/TU_USUARIO/sudoku-pro.git
git push -u origin main
```

Si tienes GitHub CLI instalado (`gh`), puedes hacerlo en un paso:

```bash
gh repo create sudoku-pro --public --source=. --remote=origin --push
```

> El repositorio no incluye datos de usuarios ni contraseñas: la base de datos se genera
> de nuevo al ejecutar `npm start`, con el administrador inicial indicado arriba.

---

## Licencia

Uso libre para fines educativos y personales. Puedes añadir la licencia que prefieras
(MIT, Apache-2.0, etc.) creando un archivo `LICENSE`.
