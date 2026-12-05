# Sudoku Pro 🎲

**Sudoku web completo con tableros aleatorios, cuentas de usuario, puntuaciones por tiempo,
logros y panel de administración.**

Sudoku Pro es una aplicación full-stack pensada para jugar y competir contra uno mismo.
El servidor genera cada tablero con **solución única**, guarda la solución y valida cada
jugada, así que el cliente no puede hacer trampas. Cada partida queda registrada en tu
perfil con su tiempo, errores, pistas y puntos obtenidos.

![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-25%20passing-1f9d6a)

---

## Características

- 🎲 Tableros 9×9 aleatorios con solución única verificada en el servidor.
- 🧩 Cuatro dificultades: **Fácil, Medio, Difícil y Experto**.
- ⏱️ Cronómetro, detección de errores, 3 pistas por partida y botón **Resolver**.
- 👤 Registro e inicio de sesión con validaciones y sesiones seguras.
- 🏅 Perfil con estadísticas, historial, mejores marcas y **8 logros**.
- 🛡️ Panel de administración con CRUD completo de usuarios y protección de cuentas.
- 📱 Interfaz responsive, sin frameworks: HTML, CSS y JavaScript puro.
- ✅ **25 tests automáticos** con el runner nativo de Node.

## Tecnologías

| Capa | Tecnología |
|------|------------|
| Backend | Node.js + Express |
| Base de datos | SQLite integrado (`node:sqlite`) |
| Autenticación | bcrypt + sesiones con cookie `HttpOnly` |
| Frontend | HTML, CSS y JavaScript (vanilla) |
| Tests | `node:test` + `node:assert` |

## Inicio rápido

Requisitos: **Node.js 22.5 o superior** (recomendado Node 24).

```bash
npm install
npm start
```

Abre <http://localhost:3000>.

> Si el puerto 3000 está ocupado: `$env:PORT=3100; npm start` (PowerShell) o
> `PORT=3100 npm start` (Bash).

La base de datos se crea automáticamente en `data/sudoku.db`.

### Administrador inicial

| Usuario | Contraseña |
|---------|------------|
| `admin` | `Admin1234` |

> Cámbiala desde el panel de administración después del primer inicio.

## Tests

```bash
npm test
```

Resultado esperado: **25 tests, 0 fallos**. Los tests de API usan una base de datos en
memoria, así que no tocan tus datos reales.

## Documentación

- [API](docs/API.md): endpoints, autenticación y respuestas.
- [Configuración](docs/CONFIGURACION.md): variables de entorno, puntuación y seguridad.
- [Desarrollo](docs/DESARROLLO.md): estructura del proyecto, tests y publicación en GitHub.

## Licencia

Uso libre para fines educativos y personales. Puedes añadir la licencia que prefieras
(MIT, Apache-2.0, etc.) creando un archivo `LICENSE`.
