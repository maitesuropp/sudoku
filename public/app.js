'use strict';

(function () {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const DIFFICULTY_LABELS = {
    facil: 'Fácil',
    medio: 'Medio',
    dificil: 'Difícil',
    experto: 'Experto'
  };

  const HINTS_PER_GAME = 3;

  const state = {
    user: null,
    view: 'auth',
    game: null,
    selected: null,
    undo: [],
    wrong: new Set(),
    autoCheck: true,
    timerId: null,
    finishing: false,
    boardEls: [],
    padEls: [],
    adminUsers: [],
    profile: null
  };

  /* ===================== Utilidades ===================== */

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function formatSeconds(total) {
    const seconds = Math.max(0, Math.floor(Number(total) || 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = seconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hours > 0 ? hours + ':' + pad(minutes) + ':' + pad(rest) : pad(minutes) + ':' + pad(rest);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function findConflicts(board) {
    const conflicts = new Set();

    function check(cells) {
      const seen = new Map();
      for (const index of cells) {
        const value = board[index];
        if (!value) continue;
        if (!seen.has(value)) seen.set(value, []);
        seen.get(value).push(index);
      }
      for (const group of seen.values()) {
        if (group.length > 1) group.forEach((index) => conflicts.add(index));
      }
    }

    for (let r = 0; r < 9; r++) check(Array.from({ length: 9 }, (_, c) => r * 9 + c));
    for (let c = 0; c < 9; c++) check(Array.from({ length: 9 }, (_, r) => r * 9 + c));
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        const cells = [];
        for (let r = br * 3; r < br * 3 + 3; r++) {
          for (let c = bc * 3; c < bc * 3 + 3; c++) cells.push(r * 9 + c);
        }
        check(cells);
      }
    }
    return conflicts;
  }

  /* ===================== API ===================== */

  async function api(path, options = {}) {
    const request = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: {}
    };

    if (options.body !== undefined) {
      request.headers['Content-Type'] = 'application/json';
      request.body = JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch('/api' + path, request);
    } catch {
      throw new Error('No se pudo conectar con el servidor');
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      // Respuesta sin JSON.
    }

    if (!response.ok) {
      const error = new Error((data && data.error) || 'Ha ocurrido un error inesperado');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  /* ===================== Avisos ===================== */

  let toastTimer = null;

  function showToast(message, type = 'info') {
    const toast = $('#toast');
    toast.textContent = message;
    toast.className = 'toast ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 3800);
  }

  function showFormError(selector, message) {
    const element = $(selector);
    if (!element) return;
    element.textContent = message;
    element.classList.remove('hidden');
  }

  function hideFormError(selector) {
    const element = $(selector);
    if (element) element.classList.add('hidden');
  }

  function setBusy(button, busy, busyLabel = 'Espera…') {
    if (!button) return;
    if (busy) {
      if (!button.dataset.label) button.dataset.label = button.textContent;
      button.disabled = true;
      button.textContent = busyLabel;
    } else {
      button.disabled = false;
      if (button.dataset.label) {
        button.textContent = button.dataset.label;
        delete button.dataset.label;
      }
    }
  }

  function isTypingTarget(element) {
    if (!element) return false;
    const tag = element.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable;
  }

  /* ===================== Construcción del tablero ===================== */

  function buildBoard() {
    const board = $('#board');
    for (let index = 0; index < 81; index++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = String(index);
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute(
        'aria-label',
        'Fila ' + (Math.floor(index / 9) + 1) + ', columna ' + ((index % 9) + 1)
      );
      cell.addEventListener('click', () => selectCell(index));
      board.appendChild(cell);
      state.boardEls.push(cell);
    }
  }

  function buildPad() {
    const pad = $('#pad');
    for (let digit = 1; digit <= 9; digit++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = '<span>' + digit + '</span><span class="badge"></span>';
      button.setAttribute('aria-label', 'Escribir ' + digit);
      button.addEventListener('click', () => placeDigit(digit));
      pad.appendChild(button);
      state.padEls.push(button);
    }
  }

  /* ===================== Sesión y navegación ===================== */

  function setUser(user) {
    state.user = user;
    $('#userName').textContent = user.displayName || user.username;
    $('#userRole').classList.toggle('hidden', user.role !== 'admin');
    $('#navAdmin').classList.toggle('hidden', user.role !== 'admin');
    $('#userPoints').textContent = String(user.totalPoints ?? 0);
  }

  function switchView(view) {
    if (!state.user) view = 'auth';
    if (view === 'admin' && (!state.user || state.user.role !== 'admin')) view = 'play';

    state.view = view;

    $$('.view').forEach((section) => {
      section.classList.toggle('hidden', section.id !== 'view-' + view);
    });
    $$('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.view === view);
    });

    const loggedIn = Boolean(state.user);
    $('#mainNav').classList.toggle('hidden', !loggedIn);
    $('#userBox').classList.toggle('hidden', !loggedIn);

    if (view === 'play') {
      if (!state.game) startNewGame({ skipConfirm: true });
      else {
        renderBoard();
        updateGameStats();
      }
    } else if (view === 'profile') {
      loadProfile();
    } else if (view === 'admin') {
      loadAdmin();
    }
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Aunque falle, cerramos la sesión en el cliente.
    }

    stopTicker();
    state.user = null;
    state.game = null;
    state.selected = null;
    state.undo = [];
    state.wrong = new Set();
    state.profile = null;
    state.view = 'auth';
    $('#win').classList.add('hidden');
    $('#loginForm').reset();
    $('#registerForm').reset();
    hideFormError('#loginError');
    hideFormError('#registerError');
    renderBoard();
    updateGameStats();
    switchView('auth');
    showToast('Sesión cerrada');
  }

  /* ===================== Autenticación ===================== */

  function setupAuth() {
    $$('.tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        $$('.tab').forEach((other) => other.classList.toggle('active', other === tab));
        const isLogin = tab.dataset.authTab === 'login';
        $('#loginForm').classList.toggle('hidden', !isLogin);
        $('#registerForm').classList.toggle('hidden', isLogin);
        hideFormError('#loginError');
        hideFormError('#registerError');
      });
    });

    $('#loginForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideFormError('#loginError');

      const login = $('#loginLogin').value.trim();
      const password = $('#loginPassword').value;

      if (!login || !password) {
        showFormError('#loginError', 'Completa tu usuario y tu contraseña.');
        return;
      }

      const button = $('#loginSubmit');
      setBusy(button, true, 'Entrando…');
      try {
        const { user } = await api('/auth/login', {
          method: 'POST',
          body: { login, password }
        });
        setUser(user);
        $('#loginForm').reset();
        switchView('play');
        showToast('¡Hola, ' + user.displayName + '!', 'success');
      } catch (error) {
        showFormError('#loginError', error.message);
      } finally {
        setBusy(button, false);
      }
    });

    $('#registerForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideFormError('#registerError');

      const displayName = $('#regName').value.trim();
      const username = $('#regUsername').value.trim();
      const email = $('#regEmail').value.trim();
      const password = $('#regPassword').value;
      const passwordConfirm = $('#regPassword2').value;

      if (!username || !email || !password) {
        showFormError('#registerError', 'Completa el usuario, el correo y la contraseña.');
        return;
      }
      if (password !== passwordConfirm) {
        showFormError('#registerError', 'Las contraseñas no coinciden.');
        return;
      }

      const button = $('#registerSubmit');
      setBusy(button, true, 'Creando cuenta…');
      try {
        const { user } = await api('/auth/register', {
          method: 'POST',
          body: { displayName, username, email, password }
        });
        setUser(user);
        $('#registerForm').reset();
        switchView('play');
        showToast('Cuenta creada. ¡A jugar!', 'success');
      } catch (error) {
        showFormError('#registerError', error.message);
      } finally {
        setBusy(button, false);
      }
    });
  }

  /* ===================== Temporizador ===================== */

  function startTicker() {
    stopTicker();
    updateTimer();
    state.timerId = setInterval(updateTimer, 250);
  }

  function stopTicker() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateTimer() {
    const game = state.game;
    const display = $('#timer');
    if (!game) {
      display.textContent = '00:00';
      return;
    }
    const seconds = Math.max(0, Math.floor((Date.now() - game.startedAtMs) / 1000));
    display.textContent = formatSeconds(seconds);
  }

  /* ===================== Render del juego ===================== */

  function renderBoard() {
    const game = state.game;
    const conflicts = game ? findConflicts(game.board) : new Set();
    const selected = state.selected;
    const selectedRow = selected !== null ? Math.floor(selected / 9) : -1;
    const selectedCol = selected !== null ? selected % 9 : -1;
    const selectedValue = selected !== null && game ? game.board[selected] : 0;

    for (let index = 0; index < 81; index++) {
      const cell = state.boardEls[index];
      const row = Math.floor(index / 9);
      const col = index % 9;
      const value = game ? game.board[index] : 0;

      cell.textContent = value ? String(value) : '';
      cell.classList.toggle('sep-r', col === 2 || col === 5);
      cell.classList.toggle('sep-b', row === 2 || row === 5);
      cell.classList.toggle('given', Boolean(game) && game.puzzle[index] !== '0');
      cell.classList.toggle(
        'wrong',
        Boolean(game) && value !== 0 && state.wrong.has(index) && state.autoCheck
      );
      cell.classList.toggle('conflict', conflicts.has(index));

      const isPeer = selected !== null && (
        row === selectedRow ||
        col === selectedCol ||
        (Math.floor(row / 3) === Math.floor(selectedRow / 3) &&
          Math.floor(col / 3) === Math.floor(selectedCol / 3))
      );

      cell.classList.toggle('peer', isPeer);
      cell.classList.toggle('same', isPeer && selectedValue !== 0 && value === selectedValue);
      cell.classList.toggle('selected', selected === index);
    }

    updatePad();
  }

  function updatePad() {
    const game = state.game;

    for (let digit = 1; digit <= 9; digit++) {
      let placed = 0;
      if (game) {
        for (let index = 0; index < 81; index++) {
          if (game.board[index] === digit && !state.wrong.has(index)) placed++;
        }
      }

      const left = Math.max(0, 9 - placed);
      const button = state.padEls[digit - 1];
      const badge = button.querySelector('.badge');

      badge.textContent = game ? (left > 0 ? String(left) : '✓') : '';
      button.classList.toggle('done', Boolean(game) && left === 0);
      button.disabled = !game || game.completed;
    }
  }

  function updateGameStats() {
    const game = state.game;

    $('#mistakes').textContent = game ? String(game.mistakes) : '0';
    $('#hintsLeft').textContent = game
      ? game.hintsLeft + ' / ' + HINTS_PER_GAME
      : HINTS_PER_GAME + ' / ' + HINTS_PER_GAME;
    $('#userPoints').textContent = String(state.user?.totalPoints ?? 0);
    updateTimer();

    $('#hintBtn').disabled = !game || game.completed || game.hintsLeft <= 0;
    $('#undoBtn').disabled = !game || game.completed || state.undo.length === 0;
    $('#eraseBtn').disabled = !game || game.completed;
    $('#solveBtn').disabled = !game || game.completed;
  }

  /* ===================== Acciones del juego ===================== */

  async function startNewGame({ skipConfirm = false } = {}) {
    if (!state.user) return;

    if (!skipConfirm && state.game && !state.game.completed) {
      if (!window.confirm('¿Empezar un nuevo juego? Perderás el progreso actual.')) return;
    }

    stopTicker();
    $('#win').classList.add('hidden');
    $('#boardLoading').classList.remove('hidden');
    $('#newGameBtn').disabled = true;

    try {
      const difficulty = $('#difficulty').value;
      const { game } = await api('/games', {
        method: 'POST',
        body: { difficulty }
      });

      state.game = {
        id: game.id,
        difficulty: game.difficulty,
        puzzle: game.puzzle,
        board: game.puzzle.split('').map(Number),
        startedAtMs: new Date(game.startedAt).getTime(),
        mistakes: game.mistakes,
        hintsUsed: game.hintsUsed,
        hintsLeft: game.hintsLeft,
        completed: false,
        autoSolved: false
      };
      state.selected = null;
      state.undo = [];
      state.wrong = new Set();
      state.finishing = false;

      renderBoard();
      updateGameStats();
      startTicker();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      $('#boardLoading').classList.add('hidden');
      $('#newGameBtn').disabled = false;
    }
  }

  function selectCell(index) {
    if (!state.game || state.game.completed) return;
    state.selected = index;
    renderBoard();
  }

  function pushUndo(index) {
    state.undo.push({ index, prev: state.game.board[index] });
    if (state.undo.length > 300) state.undo.shift();
  }

  async function placeDigit(digit) {
    const game = state.game;
    if (!game || game.completed || state.selected === null) return;

    const index = state.selected;
    if (game.puzzle[index] !== '0') return;
    if (game.board[index] === digit) return;

    const previous = game.board[index];
    pushUndo(index);
    game.board[index] = digit;
    state.wrong.delete(index);
    renderBoard();
    updateGameStats();

    try {
      const result = await api('/games/' + game.id + '/move', {
        method: 'POST',
        body: {
          row: Math.floor(index / 9),
          col: index % 9,
          value: digit
        }
      });

      game.mistakes = result.mistakes;
      if (result.correct === false) state.wrong.add(index);
      else state.wrong.delete(index);

      updateGameStats();
      renderBoard();
      checkWin();
    } catch (error) {
      game.board[index] = previous;
      if (previous === 0) state.wrong.delete(index);
      renderBoard();
      updateGameStats();
      showToast(error.message, 'error');
    }
  }

  async function eraseCell() {
    const game = state.game;
    if (!game || game.completed || state.selected === null) return;

    const index = state.selected;
    if (game.puzzle[index] !== '0' || game.board[index] === 0) return;

    const previous = game.board[index];
    pushUndo(index);
    game.board[index] = 0;
    state.wrong.delete(index);
    renderBoard();
    updateGameStats();

    try {
      await api('/games/' + game.id + '/move', {
        method: 'POST',
        body: { row: Math.floor(index / 9), col: index % 9, value: 0 }
      });
    } catch (error) {
      game.board[index] = previous;
      renderBoard();
      showToast(error.message, 'error');
    }
  }

  function undoMove() {
    const game = state.game;
    if (!game || game.completed || state.undo.length === 0) return;

    const last = state.undo.pop();
    const index = last.index;

    game.board[index] = last.prev;
    state.selected = index;
    if (last.prev === 0) state.wrong.delete(index);

    renderBoard();
    updateGameStats();

    api('/games/' + game.id + '/move', {
      method: 'POST',
      body: { row: Math.floor(index / 9), col: index % 9, value: last.prev }
    })
      .then((result) => {
        game.mistakes = result.mistakes;
        if (result.correct === false) state.wrong.add(index);
        else state.wrong.delete(index);
        updateGameStats();
        renderBoard();
        checkWin();
      })
      .catch((error) => showToast(error.message, 'error'));
  }

  async function useHint() {
    const game = state.game;
    if (!game || game.completed || game.hintsLeft <= 0) return;

    $('#hintBtn').disabled = true;

    try {
      const body = state.selected !== null
        ? { row: Math.floor(state.selected / 9), col: state.selected % 9 }
        : {};

      const result = await api('/games/' + game.id + '/hint', {
        method: 'POST',
        body
      });

      const index = result.row * 9 + result.col;
      game.board[index] = result.value;
      game.hintsUsed = result.hintsUsed;
      game.hintsLeft = result.hintsLeft;
      game.mistakes = result.mistakes;

      state.wrong.delete(index);
      state.selected = index;

      renderBoard();
      updateGameStats();

      const cell = state.boardEls[index];
      cell.classList.add('correct-flash');
      setTimeout(() => cell.classList.remove('correct-flash'), 400);

      checkWin();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      updateGameStats();
    }
  }

  async function solveGame() {
    const game = state.game;
    if (!game || game.completed) return;

    const confirmed = window.confirm(
      '¿Resolver el sudoku automáticamente? La partida no otorgará puntos.'
    );
    if (!confirmed) return;

    try {
      const result = await api('/games/' + game.id + '/solve', { method: 'POST' });

      game.board = result.solution.split('').map(Number);
      game.completed = true;
      game.autoSolved = true;
      state.wrong.clear();

      stopTicker();
      renderBoard();
      updateGameStats();
      showSolvedOverlay(result.elapsedSeconds);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  async function checkWin() {
    const game = state.game;
    if (!game || game.completed || state.finishing) return;
    if (game.board.some((value) => value === 0)) return;

    state.finishing = true;

    try {
      const result = await api('/games/' + game.id + '/finish', { method: 'POST' });

      game.completed = true;
      game.mistakes = result.mistakes;
      game.hintsUsed = result.hintsUsed;
      if (state.user) state.user.totalPoints = result.totalPoints ?? state.user.totalPoints;

      stopTicker();
      updateGameStats();
      renderBoard();
      showWinOverlay(result);
    } catch (error) {
      if (error.status === 409) {
        showToast('Hay números incorrectos: corrígelos para terminar la partida.', 'error');
      } else {
        showToast(error.message, 'error');
      }
    } finally {
      state.finishing = false;
    }
  }

  function showWinOverlay(result) {
    const breakdown = result.breakdown || {};
    $('#winEmoji').textContent = '🎉';
    $('#winTitle').textContent = '¡Resuelto!';
    $('#winPoints').textContent = String(result.points);
    $('#winDetail').textContent =
      'Tiempo ' + formatSeconds(result.elapsedSeconds) +
      ' · ' + result.mistakes + (result.mistakes === 1 ? ' error' : ' errores') +
      ' · ' + result.hintsUsed + (result.hintsUsed === 1 ? ' pista' : ' pistas') +
      '. Base ' + (breakdown.base ?? 0) +
      ' + bonus ' + (breakdown.timeBonus ?? 0) +
      ' − penalización ' + (breakdown.penalty ?? 0) + '.';
    $('#win').classList.remove('hidden');
  }

  function showSolvedOverlay(elapsedSeconds) {
    $('#winEmoji').textContent = '🧠';
    $('#winTitle').textContent = 'Resuelto automáticamente';
    $('#winPoints').textContent = '0';
    $('#winDetail').textContent =
      'Tiempo ' + formatSeconds(elapsedSeconds) + '. Esta partida no suma puntos.';
    $('#win').classList.remove('hidden');
  }

  /* ===================== Perfil ===================== */

  async function loadProfile() {
    if (!state.user) return;

    const container = $('#profileContent');
    container.innerHTML = '<div class="loading-block"><span class="spinner"></span> Cargando perfil…</div>';
    $('#profileSubtitle').textContent = '@' + state.user.username + ' · ' + state.user.email;

    try {
      const data = await api('/profile');
      state.profile = data;
      renderProfile(data);
    } catch (error) {
      container.innerHTML = '<p class="error-box">' + escapeHtml(error.message) + '</p>';
    }
  }

  function renderProfile(data) {
    const stats = data.stats;
    const user = data.user;
    const unlockedCount = data.achievements.filter((achievement) => achievement.unlocked).length;

    $('#profileSubtitle').textContent =
      '@' + user.username + ' · ' +
      (user.role === 'admin' ? 'Administrador' : 'Jugador') + ' · ' +
      'Miembro desde ' + formatDate(user.createdAt);

    const metrics = [
      ['Puntos totales', String(stats.totalPoints), stats.wins + ' partidas ganadas'],
      ['Partidas jugadas', String(stats.played), stats.wins + ' ganadas'],
      ['Mejor puntaje', String(stats.bestScore), 'por partida'],
      ['Mejor tiempo', stats.bestTime === null ? '—' : formatSeconds(stats.bestTime), 'partida ganada'],
      ['Partidas perfectas', String(stats.perfectGames), 'sin errores ni pistas']
    ]
      .map(([label, value, sub]) => (
        '<div class="card metric">' +
          '<div class="metric-label">' + label + '</div>' +
          '<div class="metric-value">' + value + '</div>' +
          '<div class="metric-sub">' + sub + '</div>' +
        '</div>'
      ))
      .join('');

    const achievements = data.achievements
      .map((achievement) => (
        '<div class="achievement ' + (achievement.unlocked ? 'unlocked' : 'locked') + '">' +
          '<div class="ach-icon">' + achievement.icon + '</div>' +
          '<div>' +
            '<div class="ach-name">' + escapeHtml(achievement.name) +
              (achievement.unlocked ? ' ✓' : '') + '</div>' +
            '<div class="ach-desc">' + escapeHtml(achievement.description) + '</div>' +
          '</div>' +
        '</div>'
      ))
      .join('');

    const difficultyRows = Object.values(stats.byDifficulty)
      .map((bucket) => (
        '<tr>' +
          '<td class="cell-strong">' + escapeHtml(bucket.label) + '</td>' +
          '<td class="num">' + bucket.played + '</td>' +
          '<td class="num">' + bucket.wins + '</td>' +
          '<td class="num">' + (bucket.bestScore || '—') + '</td>' +
          '<td class="num">' + (bucket.bestTime === null ? '—' : formatSeconds(bucket.bestTime)) + '</td>' +
          '<td class="num">' + bucket.totalPoints + '</td>' +
        '</tr>'
      ))
      .join('');

    let history;
    if (data.history.length === 0) {
      history = '<p class="muted" style="margin:0;font-size:13.5px">Todavía no has jugado ninguna partida.</p>';
    } else {
      const rows = data.history
        .map((game) => {
          let status = '<span class="pill muted">En curso</span>';
          if (game.completed) {
            status = game.autoSolved
              ? '<span class="pill info">Automática</span>'
              : '<span class="pill ok">Ganada</span>';
          }
          return (
            '<tr>' +
              '<td class="num">' + formatDateTime(game.startedAt) + '</td>' +
              '<td class="cell-strong">' + escapeHtml(DIFFICULTY_LABELS[game.difficulty] || game.difficulty) + '</td>' +
              '<td>' + status + '</td>' +
              '<td class="num">' + (game.completed ? formatSeconds(game.elapsedSeconds) : '—') + '</td>' +
              '<td class="num">' + game.mistakes + '</td>' +
              '<td class="num">' + game.hintsUsed + '</td>' +
              '<td class="num">' + (game.completed ? game.points : '—') + '</td>' +
            '</tr>'
          );
        })
        .join('');

      history =
        '<div class="table-wrap">' +
          '<table class="table">' +
            '<thead><tr>' +
              '<th>Fecha</th><th>Dificultad</th><th>Resultado</th>' +
              '<th>Tiempo</th><th>Errores</th><th>Pistas</th><th>Puntos</th>' +
            '</tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>';
    }

    $('#profileContent').innerHTML =
      '<div class="profile-metrics">' + metrics + '</div>' +
      '<div class="card panel">' +
        '<div class="panel-head"><h3>Logros</h3>' +
          '<span class="count">' + unlockedCount + ' / ' + data.achievements.length + '</span>' +
        '</div>' +
        '<div class="achievement-grid">' + achievements + '</div>' +
      '</div>' +
      '<div class="card panel">' +
        '<div class="panel-head"><h3>Estadísticas por dificultad</h3></div>' +
        '<div class="table-wrap">' +
          '<table class="table">' +
            '<thead><tr>' +
              '<th>Dificultad</th><th>Jugadas</th><th>Ganadas</th>' +
              '<th>Mejor puntaje</th><th>Mejor tiempo</th><th>Puntos</th>' +
            '</tr></thead>' +
            '<tbody>' + difficultyRows + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div class="card panel">' +
        '<div class="panel-head"><h3>Historial reciente</h3>' +
          '<span class="count">' + data.history.length + '</span>' +
        '</div>' +
        history +
      '</div>';
  }

  /* ===================== Administración ===================== */

  async function loadAdmin() {
    if (!state.user || state.user.role !== 'admin') return;

    const body = $('#adminUsersBody');
    body.innerHTML =
      '<tr><td colspan="8"><div class="loading-block">' +
        '<span class="spinner"></span> Cargando usuarios…' +
      '</div></td></tr>';

    try {
      const query = $('#adminSearch').value.trim();
      const [statsData, usersData] = await Promise.all([
        api('/admin/stats'),
        api('/admin/users' + (query ? '?q=' + encodeURIComponent(query) : ''))
      ]);

      state.adminUsers = usersData.users;
      renderAdminStats(statsData.stats);
      renderAdminUsers(usersData.users);
    } catch (error) {
      body.innerHTML =
        '<tr><td colspan="8"><p class="error-box">' + escapeHtml(error.message) + '</p></td></tr>';
      showToast(error.message, 'error');
    }
  }

  function renderAdminStats(stats) {
    const boxes = [
      ['Usuarios', stats.users],
      ['Partidas', stats.games],
      ['Completadas', stats.completed],
      ['Puntos repartidos', stats.points]
    ];

    $('#adminStats').innerHTML = boxes
      .map(([label, value]) => (
        '<div class="card stat-box">' +
          '<div class="stat-box-label">' + label + '</div>' +
          '<div class="stat-box-value">' + value + '</div>' +
        '</div>'
      ))
      .join('');
  }

  function renderAdminUsers(users) {
    const body = $('#adminUsersBody');

    if (users.length === 0) {
      body.innerHTML =
        '<tr><td colspan="8"><p class="muted" style="margin:0">' +
        'No hay usuarios que coincidan con la búsqueda.</p></td></tr>';
      return;
    }

    body.innerHTML = users
      .map((user) => (
        '<tr>' +
          '<td>' +
            '<span class="cell-strong">' + escapeHtml(user.displayName) + '</span>' +
            '<span class="cell-sub">@' + escapeHtml(user.username) + '</span>' +
          '</td>' +
          '<td>' + escapeHtml(user.email) + '</td>' +
          '<td>' + (user.role === 'admin'
            ? '<span class="pill info">Admin</span>'
            : '<span class="pill muted">Usuario</span>') + '</td>' +
          '<td>' + (user.isBanned
            ? '<span class="pill warn">Bloqueado</span>'
            : '<span class="pill ok">Activo</span>') + '</td>' +
          '<td class="num">' + user.played + '</td>' +
          '<td class="num">' + user.points + '</td>' +
          '<td class="num">' + formatDate(user.createdAt) + '</td>' +
          '<td><div class="row-actions">' +
            '<button class="btn btn-sm" type="button" data-action="edit" data-id="' + user.id + '">Editar</button>' +
            '<button class="btn btn-sm btn-danger" type="button" data-action="delete" data-id="' + user.id + '"' +
              (user.id === state.user.id ? ' disabled' : '') + '>Eliminar</button>' +
          '</div></td>' +
        '</tr>'
      ))
      .join('');
  }

  function openUserModal(user) {
    $('#userForm').reset();
    hideFormError('#userFormError');

    $('#userFormId').value = user ? String(user.id) : '';
    $('#modalTitle').textContent = user ? 'Editar usuario' : 'Nuevo usuario';
    $('#userFormName').value = user ? user.displayName : '';
    $('#userFormUsername').value = user ? user.username : '';
    $('#userFormEmail').value = user ? user.email : '';
    $('#userFormRole').value = user ? user.role : 'user';
    $('#userFormBanned').checked = user ? user.isBanned : false;
    $('#userFormPassword').value = '';
    $('#passwordHint').textContent = user ? '(vacío = no cambiar)' : '(obligatoria)';

    $('#userModal').classList.remove('hidden');
    setTimeout(() => $('#userFormName').focus(), 30);
  }

  function closeUserModal() {
    $('#userModal').classList.add('hidden');
  }

  async function deleteUser(id) {
    const user = state.adminUsers.find((item) => item.id === id);
    const label = user ? user.username : 'este usuario';

    if (!window.confirm('¿Eliminar a ' + label + '? Se borrarán también sus partidas.')) return;

    try {
      await api('/admin/users/' + id, { method: 'DELETE' });
      showToast('Usuario eliminado', 'success');
      loadAdmin();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function setupAdmin() {
    $('#adminSearch').addEventListener('input', () => {
      clearTimeout(setupAdmin.searchTimer);
      setupAdmin.searchTimer = setTimeout(loadAdmin, 300);
    });

    $('#newUserBtn').addEventListener('click', () => openUserModal(null));
    $('#refreshAdmin').addEventListener('click', loadAdmin);

    $('#adminUsersBody').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;

      const id = Number(button.dataset.id);
      if (button.dataset.action === 'edit') {
        const user = state.adminUsers.find((item) => item.id === id);
        if (user) openUserModal(user);
      } else if (button.dataset.action === 'delete') {
        deleteUser(id);
      }
    });

    $$('[data-close-modal]').forEach((element) => {
      element.addEventListener('click', closeUserModal);
    });

    $('#userForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideFormError('#userFormError');

      const id = $('#userFormId').value;
      const payload = {
        displayName: $('#userFormName').value.trim(),
        username: $('#userFormUsername').value.trim(),
        email: $('#userFormEmail').value.trim(),
        role: $('#userFormRole').value,
        isBanned: $('#userFormBanned').checked
      };

      const password = $('#userFormPassword').value;
      if (password) payload.password = password;

      const button = $('#userFormSubmit');
      setBusy(button, true, 'Guardando…');

      try {
        if (id) {
          await api('/admin/users/' + id, { method: 'PUT', body: payload });
        } else {
          await api('/admin/users', { method: 'POST', body: payload });
        }
        closeUserModal();
        showToast('Usuario guardado', 'success');
        loadAdmin();
      } catch (error) {
        showFormError('#userFormError', error.message);
      } finally {
        setBusy(button, false);
      }
    });
  }

  /* ===================== Eventos generales ===================== */

  function setupGameEvents() {
    $('#newGameBtn').addEventListener('click', () => startNewGame());
    $('#playAgainBtn').addEventListener('click', () => startNewGame({ skipConfirm: true }));
    $('#solveBtn').addEventListener('click', solveGame);
    $('#hintBtn').addEventListener('click', useHint);
    $('#undoBtn').addEventListener('click', undoMove);
    $('#eraseBtn').addEventListener('click', eraseCell);
    $('#difficulty').addEventListener('change', () => startNewGame());
    $('#refreshProfile').addEventListener('click', loadProfile);

    $('#autoCheck').addEventListener('change', (event) => {
      state.autoCheck = event.target.checked;
      renderBoard();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !$('#userModal').classList.contains('hidden')) {
        closeUserModal();
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (state.view !== 'play' || !state.game) return;

      if (event.key >= '1' && event.key <= '9') {
        placeDigit(Number(event.key));
        event.preventDefault();
        return;
      }

      if (event.key === 'Backspace' || event.key === 'Delete') {
        eraseCell();
        event.preventDefault();
        return;
      }

      const moves = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1]
      };
      const delta = moves[event.key];
      if (!delta) return;

      event.preventDefault();
      const base = state.selected === null ? 0 : state.selected;
      const row = Math.min(8, Math.max(0, Math.floor(base / 9) + delta[0]));
      const col = Math.min(8, Math.max(0, (base % 9) + delta[1]));
      state.selected = row * 9 + col;
      renderBoard();
    });
  }

  function setupNavigation() {
    $$('.nav-link').forEach((link) => {
      link.addEventListener('click', () => switchView(link.dataset.view));
    });
    $('#brandHome').addEventListener('click', () => {
      switchView(state.user ? 'play' : 'auth');
    });
    $('#logoutBtn').addEventListener('click', logout);
  }

  /* ===================== Arranque ===================== */

  async function bootstrap() {
    try {
      const { user } = await api('/auth/me');
      setUser(user);
      switchView('play');
    } catch {
      switchView('auth');
    }
  }

  buildBoard();
  buildPad();
  setupAuth();
  setupNavigation();
  setupGameEvents();
  setupAdmin();
  renderBoard();
  updateGameStats();
  bootstrap();
})();
