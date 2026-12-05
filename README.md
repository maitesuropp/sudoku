# Sudoku

**Un sudoku web para jugar, mejorar tus tiempos y desbloquear logros.**

Cada partida genera un tablero 9×9 nuevo con **solución única**. El servidor valida cada
jugada, mide tu tiempo y guarda tu progreso, así que competir contra ti mismo es parte
del juego: menos errores, menos pistas y menos tiempo significan más puntos.

---

## Cómo jugar

- Rellena las celdas vacías con números del **1 al 9**.
- No se puede repetir un número en la misma **fila**, **columna** ni **caja de 3×3**.
- Selecciona una celda y usa el teclado numérico en pantalla o tu teclado.
- Puedes moverte con las flechas y borrar con **Retroceso** o **Suprimir**.
- Tienes **3 pistas** por partida: cada una rellena una celda correcta.
- Si te bloqueas, **Resolver** completa el sudoku, pero esa partida no suma puntos.

## Dificultades y puntuación

| Dificultad | Puntos base |
|------------|-------------|
| Fácil | 100 |
| Medio | 200 |
| Difícil | 300 |
| Experto | 400 |

Los puntos se calculan con el tiempo que tardas, los errores y las pistas usadas:
cuanto más rápido y limpio juegues, mayor será la recompensa. La partida perfecta es
la que se gana sin errores y sin pistas.

## Tu progreso

Cada cuenta guarda:

- Partidas jugadas y ganadas, puntos totales y mejor puntaje.
- Mejor tiempo y estadísticas por dificultad.
- Historial reciente con tiempo, errores, pistas y puntos.
- **8 logros** que se desbloquean al alcanzar metas de victorias, velocidad,
  partidas perfectas y puntos acumulados.

## Funciones

- Tableros aleatorios con solución única verificada en el servidor.
- Cuatro dificultades, cronómetro y detección de errores.
- Resaltado de fila, columna, caja y números iguales.
- Deshacer, borrar celda y resolver automático.
- Registro e inicio de sesión con sesiones seguras.
- Panel de administración para gestionar cuentas y consultar estadísticas.
- Interfaz responsive, sin frameworks: HTML, CSS y JavaScript puro.

## Ejecutar el proyecto

Necesitas **Node.js 22.5 o superior** (recomendado Node 24).

```bash
npm install
npm start
```

Abre <http://localhost:3000>.

> Si el puerto está ocupado: `$env:PORT=3100; npm start` en PowerShell, o
> `PORT=3100 npm start` en Bash.

La base de datos se crea sola en `data/sudoku.db`. La cuenta de administrador se crea
en el primer arranque; consulta cómo definir su contraseña en
[Configuración](docs/CONFIGURACION.md).

## Tests

```bash
npm test
```

**27 tests automáticos** cubren el generador, la puntuación, la base de datos y la API
completa. Usan una base de datos en memoria, así que no tocan tus datos reales.

## Documentación

- [API](docs/API.md): endpoints, autenticación y respuestas.
- [Configuración](docs/CONFIGURACION.md): variables de entorno, puntuación y seguridad.
- [Desarrollo](docs/DESARROLLO.md): estructura del proyecto, tests y publicación en GitHub.

## Licencia

Uso libre para fines educativos y personales. Puedes añadir la licencia que prefieras
(MIT, Apache-2.0, etc.) creando un archivo `LICENSE`.
