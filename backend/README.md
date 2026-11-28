# Sudoku backend

API HTTP con Node.js 24 y SQLite nativo (`node:sqlite`), sin dependencias externas.

## Cómo se organiza el código

```text
src/
├── server.js                 # Inicia el servidor y conecta las rutas
├── database.js               # Abre SQLite y crea las tablas
├── routes/                   # Relaciona cada URL con su controlador
├── controllers/              # Lee datos, valida y arma respuestas HTTP
├── services/                 # Lógica y consultas SQL
└── utils/                    # Herramientas compartidas para HTTP y cookies
```

Ejemplo del recorrido de un inicio de sesión:

1. `routes/authRoutes.js` enlaza `POST /api/auth/login` con `login`.
2. `controllers/authController.js` recibe correo y contraseña y valida el formato.
3. `services/authService.js` consulta `users` con SQL y verifica la contraseña.
4. El controlador devuelve una respuesta JSON y crea una cookie de sesión.

Las consultas SQL están en los archivos `services/`. Por ejemplo, `SELECT` lee una fila y `INSERT` agrega una. Los `?` son parámetros que SQLite completa con los valores proporcionados.

## Desarrollo

En una terminal: `npm run dev` desde `backend/`.
En otra: `npm run dev` desde `frontend/`. Vite reenvía `/api` al puerto 3001.

La base de datos local se crea en `backend/data/sudoku.sqlite` y está excluida de Git.

Las tablas se describen en `src/database.js`: `users` guarda cuentas y estadísticas, y `sessions` vincula una sesión temporal con su cuenta.

## Rutas actuales

- `POST /api/auth/register` y `POST /api/auth/login`
- `GET /api/auth/me` y `POST /api/auth/logout`
- `POST /api/profile/wins`
- `GET /api/health`

Las contraseñas se guardan con scrypt y la cookie de sesión es HttpOnly. Las cuentas conservan victorias, puntos y mejor tiempo. Las estadísticas de invitado viven solo en React y desaparecen al salir.

## Pruebas

`npm test`

Para producción, configurar HTTPS (la cookie agrega `Secure` con `NODE_ENV=production`) y restringir los orígenes permitidos. El CRUD administrativo aún queda como siguiente etapa.

## Consultas SQL para practicar

```sql
-- Ver las cuentas (nunca incluye contraseñas en la consulta de ejemplo).
SELECT id, username, email, wins, total_points, best_time
FROM users;

-- Buscar una cuenta por correo.
SELECT id, username, wins, total_points
FROM users
WHERE email = 'persona@ejemplo.com';

-- Contar cuántas cuentas hay.
SELECT COUNT(*) AS total_users FROM users;
```

El backend usa consultas parametrizadas (`WHERE email = ?`) en lugar de insertar directamente el texto recibido en el SQL.
