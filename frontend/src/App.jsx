import { useEffect, useState } from "react";
import SudokuBoard from "./components/SudokuBoard";
import "./App.css";

const preview = [
  "5..7..2.9",
  ".8.1.6...",
  "..4...8.1",
  "2..9.4...",
  ".6..3..5.",
  "...5.1..8",
  "8...7...2",
  "...2.9.4.",
  "1.3..8..6",
];

function Brand({ compact = false }) {
  return (
    <div className={compact ? "brand brand-compact" : "brand"}>
      <div className="brand-mark" aria-hidden="true">9×9</div>
      <div>
        <p className="eyebrow">PAUSA Y CONCENTRACIÓN</p>
        <span className="brand-name">Sudoku</span>
      </div>
    </div>
  );
}

function AuthScreen({ mode, onBack, onSwitch, onAuthenticated }) {
  const isRegister = mode === "register";
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo iniciar sesión.");
      onAuthenticated(result.user);
    } catch (error) {
      setNotice(error.message === "Failed to fetch"
        ? "No se pudo conectar con el servidor. Verificá que el backend esté iniciado."
        : error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell auth-shell">
      <header className="auth-topbar">
        <button className="brand-button" type="button" onClick={onBack} aria-label="Volver al inicio">
          <Brand compact />
        </button>
        <button className="text-button" type="button" onClick={onBack}>Volver al inicio</button>
      </header>

      <section className="auth-card">
        <p className="eyebrow">{isRegister ? "TU PROGRESO, A TU RITMO" : "QUÉ BUENO VERTE"}</p>
        <h1>{isRegister ? "Crear una cuenta" : "Iniciar sesión"}</h1>
        <p className="auth-description">
          {isRegister
            ? "Guardá tus partidas, puntajes y logros para volver cuando quieras."
            : "Entrá para continuar con tu progreso y tus logros."}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Nombre de usuario
              <input name="username" autoComplete="username" minLength={3} required placeholder="Tu nombre" />
            </label>
          )}
          <label>
            Correo electrónico
            <input name="email" type="email" autoComplete="email" required placeholder="nombre@correo.com" />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={8}
              required
              placeholder={isRegister ? "Al menos 8 caracteres" : "Tu contraseña"}
            />
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            {busy ? "Conectando…" : isRegister ? "Crear cuenta" : "Iniciar sesión"}
          </button>
        </form>

        {notice && <p className="form-notice" role="status">{notice}</p>}

        <p className="auth-switch">
          {isRegister ? "¿Ya tenés una cuenta?" : "¿Todavía no tenés cuenta?"}
          <button className="text-button" type="button" onClick={() => onSwitch(isRegister ? "login" : "register")}>
            {isRegister ? "Iniciá sesión" : "Registrate"}
          </button>
        </p>
      </section>
    </main>
  );
}

function HomeScreen({ onAuth, onGuest }) {
  return (
    <main className="app-shell landing-shell">
      <header className="landing-topbar">
        <Brand />
        <span className="topbar-note">Un desafío para cada día</span>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">TU MOMENTO DE CONCENTRACIÓN</p>
          <h1>Un tablero.<br />Nueve números.<br /><span>Todo tu ingenio.</span></h1>
          <p className="landing-description">
            Disfrutá un Sudoku nuevo cada vez, elegí tu nivel y superá tu mejor marca.
          </p>

          <div className="landing-actions">
            <button className="button button-primary" type="button" onClick={() => onAuth("register")}>
              Crear cuenta
            </button>
            <button className="button button-secondary" type="button" onClick={() => onAuth("login")}>
              Iniciar sesión
            </button>
            <button className="guest-button" type="button" onClick={onGuest}>
              Jugar como invitado/a <span aria-hidden="true">→</span>
            </button>
          </div>

          <p className="guest-note">
            Podés jugar sin registrarte. El progreso de invitado se borra al salir.
          </p>
        </div>

        <div className="preview-wrap" aria-hidden="true">
          <div className="preview-glow" />
          <div className="preview-card">
            <div className="preview-topline">
              <span>PARTIDA DEL DÍA</span>
              <span className="preview-difficulty"><i /> Fácil</span>
            </div>
            <div className="preview-board">
              {preview.flatMap((row, rowIndex) =>
                row.split("").map((value, columnIndex) => {
                  const filled = value !== ".";
                  const classNames = [
                    "preview-cell",
                    filled ? "preview-filled" : "",
                    columnIndex % 3 === 2 && columnIndex !== 8 ? "preview-right" : "",
                    rowIndex % 3 === 2 && rowIndex !== 8 ? "preview-bottom" : "",
                  ].filter(Boolean).join(" ");
                  return <span className={classNames} key={`${rowIndex}-${columnIndex}`}>{filled ? value : ""}</span>;
                })
              )}
            </div>
            <div className="preview-caption">
              <span>Una partida aleatoria</span>
              <span className="preview-caption-mark">✦</span>
            </div>
          </div>
          <div className="floating-note">
            <span className="floating-icon">✓</span>
            <span><strong>Tu próximo logro</strong><small>Primera victoria</small></span>
          </div>
        </div>
      </section>

      <section className="landing-benefits" aria-label="Características">
        <div><span className="benefit-icon">9</span><p><strong>Tres niveles</strong><small>Elegí el desafío que te guste.</small></p></div>
        <div><span className="benefit-icon">◷</span><p><strong>Tu ritmo</strong><small>Jugá una partida cuando quieras.</small></p></div>
        <div><span className="benefit-icon">✦</span><p><strong>Progreso y logros</strong><small>Guardalos al crear tu cuenta.</small></p></div>
      </section>
      <footer className="app-footer">Hecho para disfrutar un número a la vez.</footer>
    </main>
  );
}

function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (result?.user) {
          setUser(result.user);
          setPage("game");
        }
      })
      .catch(() => {});
  }, []);

  async function leaveGame() {
    if (user) {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
      setUser(null);
    }
    setPage("home");
  }

  if (page === "register" || page === "login") {
    return (
      <AuthScreen
        mode={page}
        onBack={() => setPage("home")}
        onSwitch={setPage}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setPage("game");
        }}
      />
    );
  }

  if (page === "game") {
    return (
      <main className="app-shell game-shell">
        <header className="game-header">
          <Brand compact />
          <div className="guest-session">
            <span className="guest-avatar" aria-hidden="true">{user ? user.username[0].toUpperCase() : "I"}</span>
            <span>{user ? `Hola, ${user.username}` : "Jugando como invitada"}</span>
            <button className="text-button exit-button" type="button" onClick={leaveGame}>
              Salir
            </button>
          </div>
        </header>
        <p className="game-intro">Completá filas, columnas y bloques con los números del 1 al 9.</p>
        <SudokuBoard user={user} />
        <footer className="app-footer">{user ? "Tus partidas ganadas se guardan en tu cuenta." : "Tu tiempo, puntos y logros de invitada son temporales."}</footer>
      </main>
    );
  }

  return (
    <HomeScreen
      onAuth={setPage}
      onGuest={() => setPage("game")}
    />
  );
}

export default App;
