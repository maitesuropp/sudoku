# API

Todas las rutas devuelven JSON. Las rutas protegidas usan la cookie de sesión
`sudoku_session`, creada al iniciar sesión o registrarse.

## Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Crear cuenta e iniciar sesión. |
| POST | `/api/auth/login` | Iniciar sesión con usuario o correo. |
| POST | `/api/auth/logout` | Cerrar sesión. |
| GET | `/api/auth/me` | Usuario actual y puntos totales. |

**Registro** recibe `{ displayName?, username, email, password }` y devuelve
`201` con `{ user }`. Valida longitud y formato de usuario, correo y contraseña,
y responde `409` si el usuario o el correo ya existen.

**Login** recibe `{ login, password }`, donde `login` puede ser el usuario o el correo.
Devuelve `401` con credenciales incorrectas y `403` si la cuenta está bloqueada.

## Partidas

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/games` | Crear partida (`{ difficulty }`). |
| GET | `/api/games` | Historial de partidas del usuario. |
| POST | `/api/games/:id/move` | Registrar jugada (`{ row, col, value }`). |
| POST | `/api/games/:id/hint` | Pedir pista (opcional `{ row, col }`). |
| POST | `/api/games/:id/solve` | Resolver automáticamente (0 puntos). |
| POST | `/api/games/:id/finish` | Validar y cerrar la partida. |

- `POST /api/games` devuelve el puzzle y los datos iniciales; **nunca la solución**.
- `move` responde `{ correct, mistakes, value }`. Una celda fija devuelve `400`.
- `hint` rellena una celda correcta; máximo 3 pistas por partida.
- `solve` devuelve la solución, marca la partida como automática y asigna 0 puntos.
- `finish` responde `409` si el tablero está incompleto o tiene errores.
  Al ganar devuelve puntos, tiempo, errores, pistas y desglose.

## Perfil

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/profile` | Estadísticas, logros e historial. |

Incluye partidas jugadas/ganadas, puntos totales, mejor puntaje, mejor tiempo,
partidas perfectas, estadísticas por dificultad, 8 logros e historial reciente.

## Administración

Requieren rol `admin`; un usuario normal recibe `403`.

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/admin/stats` | Estadísticas globales. |
| GET | `/api/admin/users?q=` | Buscar/listar usuarios. |
| POST | `/api/admin/users` | Crear usuario. |
| PUT | `/api/admin/users/:id` | Editar usuario. |
| DELETE | `/api/admin/users/:id` | Eliminar usuario. |

Protecciones: un administrador no puede quitarse el rol, bloquearse ni eliminarse a sí
mismo, y el sistema no puede quedarse sin administradores.

## Códigos de estado

| Código | Significado |
|--------|-------------|
| 200 / 201 | Operación correcta. |
| 400 | Datos inválidos o jugada no permitida. |
| 401 | Sin sesión o sesión caducada. |
| 403 | Sin permisos o cuenta bloqueada. |
| 404 | Recurso no encontrado. |
| 409 | Conflicto (duplicados, partida ya terminada, tablero incorrecto). |
| 500 | Error interno. |
