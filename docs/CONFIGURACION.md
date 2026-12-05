# Configuración

## Variables de entorno

| Variable | Por defecto | Descripción |
|----------|-------------|-------------|
| `PORT` | `3000` | Puerto HTTP. |
| `DB_PATH` | `data/sudoku.db` | Ruta del archivo SQLite. |
| `ADMIN_USERNAME` | `admin` | Usuario del admin inicial. |
| `ADMIN_EMAIL` | `admin@sudoku.local` | Correo del admin inicial. |
| `ADMIN_PASSWORD` | Se genera al azar | Contraseña del admin inicial. |
| `ADMIN_NAME` | `Administrador` | Nombre visible del admin inicial. |
| `SESSION_TTL_MS` | 7 días | Duración de la sesión en milisegundos. |
| `COOKIE_SECURE` | `0` | `1` para cookies `Secure` (requiere HTTPS). |

Las variables de administrador solo se usan si **todavía no existe ningún admin**.
Si ya existe, no se vuelve a crear ni se cambia su contraseña.

Si no defines `ADMIN_PASSWORD`, el primer arranque genera una contraseña aleatoria y la
muestra **una sola vez** en la consola. Guárdala antes de cerrar la terminal.

Ejemplo en PowerShell:

```powershell
$env:ADMIN_PASSWORD="<tu-contraseña-segura>"; npm start
```

## Puntuación

```
puntos = max(0, base + bonus_tiempo − errores × 10 − pistas × 15)
bonus_tiempo = round(base × (1 − segundos / 900))   // 0 si se tarda 15 min o más
```

| Dificultad | Base |
|------------|------|
| Fácil | 100 |
| Medio | 200 |
| Difícil | 300 |
| Experto | 400 |

- El tiempo se calcula **en el servidor** desde que se crea la partida.
- Cada error resta 10 puntos; cada pista, 15.
- Resolver automáticamente otorga **0 puntos**.
- La puntuación mínima es 0.

## Seguridad

- Contraseñas con **bcrypt** (nunca en texto plano).
- Tokens de sesión aleatorios; en la base de datos solo se guarda su **hash SHA-256**.
- Cookies `HttpOnly` y `SameSite=Lax`; marca `Secure` con `COOKIE_SECURE=1` en HTTPS.
- Consultas SQL siempre parametrizadas.
- Validación y autorización en el servidor; el cliente no decide la solución ni los puntos.
- Protección contra administradores que se eliminan o degradan a sí mismos.
- `data/`, `.env` y `node_modules/` están excluidos de git.

## Producción

Se recomienda:

- Servir la aplicación detrás de HTTPS con un proxy inverso (Nginx o Caddy).
- Definir `ADMIN_PASSWORD` antes del primer arranque.
- Configurar `COOKIE_SECURE=1`.
- Hacer copias de seguridad de `data/sudoku.db`.
- Ejecutar con un gestor de procesos (systemd, PM2, Docker, etc.).
