# Desarrollo

## Estructura del proyecto

```
.
├── public/
│   ├── index.html        # Interfaz: acceso, juego, perfil y administración
│   ├── styles.css        # Estilos responsive
│   └── app.js            # Lógica del cliente y llamadas a la API
├── src/
│   ├── app.js            # Fábrica de la aplicación Express
│   ├── server.js         # Arranque del servidor y configuración
│   ├── db.js             # Esquema SQLite y admin inicial
│   ├── auth.js           # Sesiones, cookies y autorización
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

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm start` | Arranca el servidor. |
| `npm run dev` | Arranca con recarga automática. |
| `npm test` | Ejecuta los 27 tests. |
| `npm run test:watch` | Tests en modo vigilancia. |

## Tests

- `tests/sudoku.test.js`: generador, aleatoriedad, solución única, solver,
  conflictos y conversión de tableros.
- `tests/scoring.test.js`: fórmula, bonus por tiempo, penalizaciones, mínimos
  y validación de dificultades.
- `tests/db.test.js`: creación del admin inicial y generación de contraseña aleatoria.
- `tests/api.test.js`: registro, validaciones, login/logout, sesiones, partida
  completa, pistas, victoria, resolver automático, permisos de administración,
  CRUD, bloqueo de cuentas y protecciones del propio administrador.

Los tests de API levantan un servidor en un puerto aleatorio con una base de datos
en memoria (`:memory:`), por lo que no modifican `data/sudoku.db`.

## Publicación en GitHub

Repositorio: <https://github.com/maitesuropp/sudoku>

```bash
git remote add origin https://github.com/maitesuropp/sudoku.git
git push -u origin main
```

- El `.gitignore` excluye `node_modules/`, `data/` y `.env`.
- La historia anterior del repositorio se conserva en la rama
  `respaldo-antes-de-reemplazar`.
- La base de datos no se publica: se genera de nuevo al ejecutar `npm start`.
