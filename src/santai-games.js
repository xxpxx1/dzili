function mk(tag, cls = "", text = "") {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeSet(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function injectGamesStyle() {
  if (document.getElementById("dzs-games-style")) return;
  const st = document.createElement("style");
  st.id = "dzs-games-style";
  st.textContent = [
    ".dzg-wrap{display:grid;gap:10px}",
    ".dzg-hud{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;font-size:12px;color:#5c3246}",
    ".dzg-badges{display:flex;flex-wrap:wrap;gap:6px}",
    ".dzg-badge{padding:3px 9px;border-radius:999px;background:#fff5f8;border:1px solid #f1c0d0;font-weight:700;color:#3b1724}",
    ".dzg-board2048{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;background:#f4d4df;padding:7px;border-radius:14px;touch-action:none;user-select:none;max-width:300px;width:100%;margin:0 auto;box-sizing:border-box}",
    ".dzg-tile{aspect-ratio:1/1;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:20px;color:#3b1724;background:rgba(255,255,255,.55)}",
    ".dzg-tile.sm{font-size:16px}",
    ".dzg-tile.xs{font-size:13px}",
    ".dzg-dpad{display:grid;grid-template-columns:repeat(3,48px);gap:5px;justify-content:center;margin-top:2px}",
    ".dzg-dpad button{height:36px;border-radius:10px;border:1px solid #f1c0d0;background:#fff;color:#3b1724;font-weight:700;cursor:pointer}",
    ".dzg-ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;max-width:252px;width:100%;margin:0 auto}",
    ".dzg-cell{aspect-ratio:1/1;border-radius:12px;border:1px solid #f1c0d0;background:#fff;font-size:30px;font-weight:800;color:#dd3163;cursor:pointer;display:grid;place-items:center}",
    ".dzg-cell.is-o{color:#6d4aff}",
    ".dzg-cell.is-win{background:#ffe4ee;border-color:#dd3163}",
    ".dzg-cell:disabled{cursor:default}",
    ".dzg-seq{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:12px 8px;border-radius:14px;background:#fff5f8;border:1px solid #f1c0d0}",
    ".dzg-num{min-width:44px;padding:8px 10px;text-align:center;border-radius:10px;background:#fff;border:1px solid #f4bfd0;font-weight:800;font-size:17px;color:#3b1724}",
    ".dzg-num.q{background:#dd3163;border-color:#dd3163;color:#fff}",
    ".dzg-opts{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}",
    ".dzg-opt{padding:11px 10px;border-radius:12px;border:1px solid #f1c0d0;background:#fff;color:#3b1724;font-weight:700;font-size:16px;cursor:pointer}",
    ".dzg-opt.ok{background:#d1fae5;border-color:#059669;color:#065f46}",
    ".dzg-opt.bad{background:#fee2e2;border-color:#dc2626;color:#991b1b}",
    ".dzg-modes{display:flex;flex-wrap:wrap;gap:6px}",
    ".dzg-chip{padding:5px 10px;border-radius:999px;border:1px solid #f1c0d0;background:#fff;color:#5c3246;font-size:12px;font-weight:600;cursor:pointer}",
    ".dzg-chip.on{background:#dd3163;border-color:#dd3163;color:#fff}",
    ".dzg-bar{height:8px;border-radius:999px;background:#f8dce6;overflow:hidden}",
    ".dzg-bar>i{display:block;height:100%;background:#dd3163;transition:width .1s linear}",
    ".dzg-prompt{text-align:center;font-size:26px;font-weight:800;color:#3b1724;padding:12px 8px;border-radius:14px;background:#fff5f8;border:1px solid #f1c0d0}",
    ".dzg-note{margin:0;font-size:12px;line-height:1.45;color:#5c3246;text-align:center;min-height:18px}",
    ".dzg-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}"
  ].join("\n");
  document.head.appendChild(st);
}

// === 1. 2048 Mini ===
function buildGame2048() {
  injectGamesStyle();
  const STORE = "dzili_game_2048_v1";
  const COLORS = {
    2: ["#fff5f8", "#3b1724"],
    4: ["#ffe4ee", "#3b1724"],
    8: ["#ffc6da", "#3b1724"],
    16: ["#ff9ec2", "#2b1420"],
    32: ["#f46c98", "#ffffff"],
    64: ["#dd3163", "#ffffff"],
    128: ["#c4b5fd", "#2e1065"],
    256: ["#a78bfa", "#ffffff"],
    512: ["#7c3aed", "#ffffff"],
    1024: ["#0d9488", "#ffffff"],
    2048: ["#0f766e", "#ffffff"]
  };

  let grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  let score = 0;
  let best = Number(safeGet(STORE, { best: 0 }).best) || 0;
  let undoSnap = null;
  let gameOver = false;
  let hit2048 = false;

  const card = mk("section", "dzs-card dzg-wrap");
  const head = mk("div", "dzg-hud");
  const badges = mk("div", "dzg-badges");
  const scoreEl = mk("span", "dzg-badge", "Skor: 0");
  const bestEl = mk("span", "dzg-badge", `Terbaik: ${best}`);
  badges.append(scoreEl, bestEl);
  head.append(mk("h3", "dzs-title", "2048 Mini"), badges);

  const board = mk("div", "dzg-board2048");
  const cells = [];
  for (let i = 0; i < 16; i += 1) {
    const c = mk("div", "dzg-tile");
    cells.push(c);
    board.appendChild(c);
  }

  const note = mk("p", "dzg-note", "Geser kotak atau pakai tombol panah untuk menggabungkan angka sama.");

  const dpad = mk("div", "dzg-dpad");
  const padMap = [
    ["", null], ["↑", "up"], ["", null],
    ["←", "left"], ["↓", "down"], ["→", "right"]
  ];
  padMap.forEach(([label, dir]) => {
    if (!dir) { dpad.appendChild(mk("span")); return; }
    const b = mk("button", "", label);
    b.type = "button";
    b.setAttribute("aria-label", `Geser ${dir}`);
    b.addEventListener("click", () => move(dir));
    dpad.appendChild(b);
  });

  const actions = mk("div", "dzg-actions");
  const undoBtn = mk("button", "dzs-btn", "Undo");
  undoBtn.type = "button";
  const resetBtn = mk("button", "dzs-btn", "Main Lagi");
  resetBtn.type = "button";
  actions.append(undoBtn, resetBtn);

  card.append(head, board, note, dpad, actions);

  const cloneGrid = (g) => g.map((r) => [...r]);

  function addTile() {
    const empty = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (grid[r][c] === 0) empty.push([r, c]);
      }
    }
    if (!empty.length) return;
    const [r, c] = empty[rand(0, empty.length - 1)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function slideLine(line) {
    const nums = line.filter((v) => v > 0);
    const out = [];
    let gained = 0;
    for (let i = 0; i < nums.length; i += 1) {
      if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
        const val = nums[i] * 2;
        out.push(val);
        gained += val;
        i += 1;
      } else {
        out.push(nums[i]);
      }
    }
    while (out.length < 4) out.push(0);
    return { line: out, gained };
  }

  function canMove(g) {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (g[r][c] === 0) return true;
        if (c < 3 && g[r][c] === g[r][c + 1]) return true;
        if (r < 3 && g[r][c] === g[r + 1][c]) return true;
      }
    }
    return false;
  }

  function render() {
    let maxVal = 0;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const v = grid[r][c];
        if (v > maxVal) maxVal = v;
        const cell = cells[r * 4 + c];
        cell.textContent = v ? String(v) : "";
        cell.className = "dzg-tile" + (v >= 1024 ? " xs" : v >= 128 ? " sm" : "");
        if (v) {
          const [bg, fg] = COLORS[v] || ["#0f172a", "#ffffff"];
          cell.style.background = bg;
          cell.style.color = fg;
        } else {
          cell.style.background = "";
          cell.style.color = "";
        }
      }
    }
    scoreEl.textContent = `Skor: ${score}`;
    bestEl.textContent = `Terbaik: ${best}`;
    undoBtn.disabled = !undoSnap;
    if (maxVal >= 2048 && !hit2048) {
      hit2048 = true;
      note.textContent = "Tembus 2048! Kamu masih bisa lanjut ke angka lebih tinggi.";
    }
  }

  function move(dir) {
    if (gameOver) return;
    const prev = cloneGrid(grid);
    const prevScore = score;
    const next = cloneGrid(grid);
    let gained = 0;

    if (dir === "left" || dir === "right") {
      for (let r = 0; r < 4; r += 1) {
        const src = dir === "right" ? [...grid[r]].reverse() : [...grid[r]];
        const res = slideLine(src);
        next[r] = dir === "right" ? res.line.reverse() : res.line;
        gained += res.gained;
      }
    } else {
      for (let c = 0; c < 4; c += 1) {
        const col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
        const src = dir === "down" ? col.reverse() : col;
        const res = slideLine(src);
        const out = dir === "down" ? res.line.reverse() : res.line;
        for (let r = 0; r < 4; r += 1) next[r][c] = out[r];
        gained += res.gained;
      }
    }

    if (JSON.stringify(prev) === JSON.stringify(next)) return;
    undoSnap = { grid: prev, score: prevScore };
    grid = next;
    score += gained;
    addTile();
    if (score > best) {
      best = score;
      safeSet(STORE, { best });
    }
    if (!canMove(grid)) {
      gameOver = true;
      note.textContent = "Tidak ada langkah tersisa. Tekan Undo atau Main Lagi.";
    }
    render();
  }

  function reset() {
    grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    score = 0;
    undoSnap = null;
    gameOver = false;
    hit2048 = false;
    addTile();
    addTile();
    note.textContent = "Geser kotak atau pakai tombol panah untuk menggabungkan angka sama.";
    render();
  }

  undoBtn.addEventListener("click", () => {
    if (!undoSnap) return;
    grid = undoSnap.grid;
    score = undoSnap.score;
    undoSnap = null;
    gameOver = false;
    note.textContent = "Mundur 1 langkah.";
    render();
  });
  resetBtn.addEventListener("click", reset);

  let startPt = null;
  board.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (t) startPt = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  board.addEventListener("touchend", (e) => {
    if (!startPt) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - startPt.x;
    const dy = t.clientY - startPt.y;
    startPt = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  }, { passive: true });

  const onKey = (e) => {
    if (!card.isConnected) { window.removeEventListener("keydown", onKey); return; }
    if (!card.getClientRects().length) return;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
    if (map[e.key]) {
      e.preventDefault();
      move(map[e.key]);
    }
  };
  window.addEventListener("keydown", onKey);

  reset();
  return { card, stop() {} };
}

// === 2. Tic-Tac-Toe ===
function buildTicTacToe() {
  injectGamesStyle();
  const STORE = "dzili_game_ttt_v1";
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  const stats = safeGet(STORE, { win: 0, draw: 0, loss: 0 });
  let mode = "easy"; // easy | hard | pvp
  let board = Array(9).fill("");
  let turn = "X";
  let over = false;
  let winLine = [];
  let botTimer = null;

  const card = mk("section", "dzs-card dzg-wrap");
  const head = mk("div", "dzg-hud");
  const statEl = mk("span", "dzg-badge");
  head.append(mk("h3", "dzs-title", "Tic-Tac-Toe"), statEl);

  const modesRow = mk("div", "dzg-modes");
  const modeDefs = [
    ["easy", "Bot Santai"],
    ["hard", "Bot Pintar"],
    ["pvp", "2 Pemain"]
  ];
  const modeBtns = modeDefs.map(([key, label]) => {
    const b = mk("button", "dzg-chip", label);
    b.type = "button";
    b.addEventListener("click", () => {
      mode = key;
      updateModeBtns();
      reset();
    });
    modesRow.appendChild(b);
    return { key, b };
  });

  const gridEl = mk("div", "dzg-ttt");
  const cellBtns = [];
  for (let i = 0; i < 9; i += 1) {
    const btn = mk("button", "dzg-cell");
    btn.type = "button";
    btn.setAttribute("aria-label", `Kotak ${i + 1}`);
    btn.addEventListener("click", () => handleMove(i));
    cellBtns.push(btn);
    gridEl.appendChild(btn);
  }

  const note = mk("p", "dzg-note");
  const actions = mk("div", "dzg-actions");
  const resetBtn = mk("button", "dzs-btn", "Ulang Ronde");
  resetBtn.type = "button";
  resetBtn.addEventListener("click", reset);
  actions.appendChild(resetBtn);

  card.append(head, modesRow, gridEl, note, actions);

  function updateModeBtns() {
    modeBtns.forEach(({ key, b }) => b.classList.toggle("on", key === mode));
  }

  function findWinner(b) {
    for (const line of LINES) {
      const [a, c, d] = line;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
    }
    if (b.every(Boolean)) return { winner: "draw", line: [] };
    return null;
  }

  function minimax(b, isMax, depth) {
    const res = findWinner(b);
    if (res) {
      if (res.winner === "O") return 10 - depth;
      if (res.winner === "X") return depth - 10;
      return 0;
    }
    let best = isMax ? -Infinity : Infinity;
    for (let i = 0; i < 9; i += 1) {
      if (b[i]) continue;
      b[i] = isMax ? "O" : "X";
      const val = minimax(b, !isMax, depth + 1);
      b[i] = "";
      best = isMax ? Math.max(best, val) : Math.min(best, val);
    }
    return best;
  }

  function pickBotMove() {
    const empty = [];
    for (let i = 0; i < 9; i += 1) if (!board[i]) empty.push(i);
    if (!empty.length) return -1;

    if (mode === "easy") {
      if (Math.random() < 0.6) return empty[rand(0, empty.length - 1)];
      for (const mark of ["O", "X"]) {
        for (const i of empty) {
          board[i] = mark;
          const hit = findWinner(board)?.winner === mark;
          board[i] = "";
          if (hit) return i;
        }
      }
      return empty[rand(0, empty.length - 1)];
    }

    if (empty.length === 9) return 4;
    let bestScore = -Infinity;
    let moveIdx = empty[0];
    for (const i of empty) {
      board[i] = "O";
      const val = minimax(board, false, 0);
      board[i] = "";
      if (val > bestScore) {
        bestScore = val;
        moveIdx = i;
      }
    }
    return moveIdx;
  }

  function render() {
    statEl.textContent = `M:${stats.win} • S:${stats.draw} • K:${stats.loss}`;
    cellBtns.forEach((btn, i) => {
      const v = board[i];
      btn.textContent = v;
      btn.classList.toggle("is-o", v === "O");
      btn.classList.toggle("is-win", winLine.includes(i));
      btn.disabled = over || Boolean(v) || (mode !== "pvp" && turn === "O");
    });
  }

  function finish(res) {
    over = true;
    winLine = res.line;
    if (res.winner === "draw") {
      if (mode !== "pvp") stats.draw += 1;
      note.textContent = "Hasil seri! Mau ulang lagi?";
    } else if (mode === "pvp") {
      note.textContent = `Pemain ${res.winner} menang!`;
    } else if (res.winner === "X") {
      stats.win += 1;
      note.textContent = "Kamu menang!";
    } else {
      stats.loss += 1;
      note.textContent = "Bot menang ronde ini. Coba lagi!";
    }
    safeSet(STORE, stats);
    render();
  }

  function handleMove(idx) {
    if (over || board[idx] || (mode !== "pvp" && turn === "O")) return;
    board[idx] = turn;
    const res = findWinner(board);
    if (res) { finish(res); return; }
    turn = turn === "X" ? "O" : "X";
    if (mode === "pvp") {
      note.textContent = `Giliran pemain ${turn}.`;
      render();
      return;
    }
    note.textContent = "Giliran bot...";
    render();
    botTimer = setTimeout(() => {
      if (over || turn !== "O" || !card.isConnected) return;
      const pick = pickBotMove();
      if (pick >= 0) board[pick] = "O";
      const botRes = findWinner(board);
      if (botRes) { finish(botRes); return; }
      turn = "X";
      note.textContent = "Giliran kamu (X).";
      render();
    }, 240);
  }

  function stop() {
    if (botTimer) {
      clearTimeout(botTimer);
      botTimer = null;
    }
  }

  function reset() {
    stop();
    board = Array(9).fill("");
    turn = "X";
    over = false;
    winLine = [];
    note.textContent = mode === "pvp" ? "Giliran pemain X." : "Giliran kamu (X).";
    render();
  }

  updateModeBtns();
  reset();
  return { card, stop };
}

// === 3. Tebak Pola & Deret ===
function buildPatternGame() {
  injectGamesStyle();
  const STORE = "dzili_game_pattern_v1";
  let streak = 0;
  let best = Number(safeGet(STORE, { best: 0 }).best) || 0;
  let lastType = -1;
  let cur = null;
  let answered = false;

  const card = mk("section", "dzs-card dzg-wrap");
  const head = mk("div", "dzg-hud");
  const badges = mk("div", "dzg-badges");
  const streakEl = mk("span", "dzg-badge", "Beruntun: 0");
  const bestEl = mk("span", "dzg-badge", `Rekor: ${best}`);
  badges.append(streakEl, bestEl);
  head.append(mk("h3", "dzs-title", "Tebak Pola"), badges);

  const seqRow = mk("div", "dzg-seq");
  const optsGrid = mk("div", "dzg-opts");
  const note = mk("p", "dzg-note");
  const actions = mk("div", "dzg-actions");
  const nextBtn = mk("button", "dzs-btn", "Soal Berikutnya");
  nextBtn.type = "button";
  nextBtn.hidden = true;
  actions.appendChild(nextBtn);

  card.append(head, seqRow, optsGrid, note, actions);

  function genPuzzle() {
    let type = rand(0, 5);
    if (type === lastType) type = (type + 1) % 6;
    lastType = type;

    if (type === 0) {
      const d = rand(2, 9) * (Math.random() < 0.35 ? -1 : 1);
      const a = d < 0 ? rand(30, 60) : rand(1, 20);
      return {
        terms: [a, a + d, a + 2 * d, a + 3 * d],
        ans: a + 4 * d,
        explain: `Pola tambah tetap ${d > 0 ? `+${d}` : d}.`
      };
    }
    if (type === 1) {
      const r = rand(2, 3);
      const a = rand(1, 4);
      return {
        terms: [a, a * r, a * r * r, a * r * r * r],
        ans: a * Math.pow(r, 4),
        explain: `Pola dikali ${r} setiap langkah.`
      };
    }
    if (type === 2) {
      const a = rand(1, 10);
      const d0 = rand(1, 4);
      const inc = rand(1, 3);
      const t = [a];
      for (let i = 0; i < 4; i += 1) t.push(t[i] + d0 + i * inc);
      return {
        terms: t.slice(0, 4),
        ans: t[4],
        explain: `Selisihnya naik +${inc} tiap langkah (+${d0}, +${d0 + inc}, +${d0 + 2 * inc}, +${d0 + 3 * inc}).`
      };
    }
    if (type === 3) {
      const a = rand(1, 7);
      const b = rand(2, 8);
      const t3 = a + b;
      const t4 = b + t3;
      return {
        terms: [a, b, t3, t4],
        ans: t3 + t4,
        explain: "Tiap angka adalah jumlah dua angka sebelumnya."
      };
    }
    if (type === 4) {
      const p = rand(3, 8);
      const q = rand(1, p - 1);
      const a = rand(2, 12);
      return {
        terms: [a, a + p, a + p - q, a + 2 * p - q],
        ans: a + 2 * p - 2 * q,
        explain: `Pola selang-seling: +${p}, lalu -${q}.`
      };
    }
    const k = rand(1, 4);
    const c = rand(-2, 5);
    const sq = (n) => n * n + c;
    return {
      terms: [sq(k), sq(k + 1), sq(k + 2), sq(k + 3)],
      ans: sq(k + 4),
      explain: `Pola kuadrat (${k}²..${k + 4}²) ditambah ${c}.`
    };
  }

  function makeChoices(ans) {
    const opts = new Set([ans]);
    let tries = 0;
    while (opts.size < 4 && tries < 60) {
      tries += 1;
      const span = Math.max(2, Math.round(Math.abs(ans) * 0.25));
      const delta = rand(1, Math.min(12, span)) * (Math.random() < 0.5 ? -1 : 1);
      opts.add(ans + delta);
    }
    let step = 1;
    while (opts.size < 4) {
      opts.add(ans + step);
      step += 1;
    }
    return shuffle([...opts]);
  }

  function loadRound() {
    cur = genPuzzle();
    answered = false;
    nextBtn.hidden = true;
    note.textContent = "Pilih angka berikutnya yang paling cocok.";

    seqRow.textContent = "";
    cur.terms.forEach((n) => seqRow.appendChild(mk("span", "dzg-num", String(n))));
    seqRow.appendChild(mk("span", "dzg-num q", "?"));

    optsGrid.textContent = "";
    const choices = makeChoices(cur.ans);
    choices.forEach((val) => {
      const btn = mk("button", "dzg-opt", String(val));
      btn.type = "button";
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const ok = val === cur.ans;
        if (ok) {
          streak += 1;
          if (streak > best) {
            best = streak;
            safeSet(STORE, { best });
          }
          note.textContent = `Tepat! ${cur.explain}`;
        } else {
          streak = 0;
          note.textContent = `Jawabannya ${cur.ans}. ${cur.explain}`;
        }
        streakEl.textContent = `Beruntun: ${streak}`;
        bestEl.textContent = `Rekor: ${best}`;
        Array.from(optsGrid.children).forEach((b) => {
          const bv = Number(b.textContent);
          b.disabled = true;
          if (bv === cur.ans) b.classList.add("ok");
          else if (b === btn && !ok) b.classList.add("bad");
        });
        nextBtn.hidden = false;
      });
      optsGrid.appendChild(btn);
    });
  }

  nextBtn.addEventListener("click", loadRound);
  loadRound();
  return { card, stop() {} };
}

// === 4. Hitung Cepat 30 Detik ===
function buildQuickMath() {
  injectGamesStyle();
  const STORE = "dzili_game_qmath_v1";
  const DUR = 30;
  const bestMap = safeGet(STORE, { santai: 0, sedang: 0, ngebut: 0 });
  let level = "santai";
  let score = 0;
  let streak = 0;
  let running = false;
  let endAt = 0;
  let timerId = null;
  let cur = null;

  const card = mk("section", "dzs-card dzg-wrap");
  const head = mk("div", "dzg-hud");
  const badges = mk("div", "dzg-badges");
  const scoreEl = mk("span", "dzg-badge", "Skor: 0");
  const bestEl = mk("span", "dzg-badge", `Terbaik: ${bestMap[level] || 0}`);
  badges.append(scoreEl, bestEl);
  head.append(mk("h3", "dzs-title", "Hitung Cepat 30s"), badges);

  const modesRow = mk("div", "dzg-modes");
  const lvBtns = [["santai", "Santai"], ["sedang", "Sedang"], ["ngebut", "Ngebut"]].map(([k, lbl]) => {
    const b = mk("button", "dzg-chip", lbl);
    b.type = "button";
    b.addEventListener("click", () => {
      level = k;
      if (running) stop("Level diganti. Tekan Mulai untuk ronde baru.");
      updateHud();
    });
    modesRow.appendChild(b);
    return { k, b };
  });

  const barWrap = mk("div", "dzg-bar");
  const barFill = mk("i");
  barFill.style.width = "100%";
  barWrap.appendChild(barFill);

  const promptEl = mk("div", "dzg-prompt", "Tekan Mulai");
  const optsGrid = mk("div", "dzg-opts");
  const note = mk("p", "dzg-note", "Jawab benar beruntun untuk bonus poin.");
  const actions = mk("div", "dzg-actions");
  const startBtn = mk("button", "dzs-btn", "Mulai");
  startBtn.type = "button";
  actions.appendChild(startBtn);

  card.append(head, modesRow, barWrap, promptEl, optsGrid, note, actions);

  function updateHud() {
    lvBtns.forEach(({ k, b }) => b.classList.toggle("on", k === level));
    scoreEl.textContent = `Skor: ${score}`;
    bestEl.textContent = `Terbaik: ${bestMap[level] || 0}`;
  }

  function genQuestion() {
    const ops = level === "santai" ? ["+", "-"] : ["+", "-", "×", "÷"];
    const op = ops[rand(0, ops.length - 1)];
    let a = 0;
    let b = 0;
    let ans = 0;
    if (op === "+") {
      const mx = level === "santai" ? 20 : level === "sedang" ? 45 : 95;
      a = rand(2, mx); b = rand(2, mx); ans = a + b;
    } else if (op === "-") {
      const mx = level === "santai" ? 25 : level === "sedang" ? 60 : 120;
      a = rand(8, mx); b = rand(1, a - 1); ans = a - b;
    } else if (op === "×") {
      const mx = level === "sedang" ? 9 : 14;
      a = rand(2, mx); b = rand(2, 12); ans = a * b;
    } else {
      const mx = level === "sedang" ? 9 : 12;
      b = rand(2, mx); ans = rand(2, mx); a = b * ans;
    }
    const opts = new Set([ans]);
    let tries = 0;
    while (opts.size < 4 && tries < 60) {
      tries += 1;
      const cand = ans + rand(1, 9) * (Math.random() < 0.5 ? -1 : 1);
      if (cand >= 0) opts.add(cand);
    }
    let step = 1;
    while (opts.size < 4) { opts.add(ans + step); step += 1; }
    return { text: `${a} ${op} ${b} = ?`, ans, choices: shuffle([...opts]) };
  }

  function showQuestion() {
    cur = genQuestion();
    promptEl.textContent = cur.text;
    optsGrid.textContent = "";
    cur.choices.forEach((val) => {
      const b = mk("button", "dzg-opt", String(val));
      b.type = "button";
      b.addEventListener("click", () => {
        if (!running) return;
        if (val === cur.ans) {
          streak += 1;
          const mult = streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
          score += mult;
          note.textContent = mult > 1 ? `Benar! Kombo x${mult}` : "Benar!";
        } else {
          streak = 0;
          note.textContent = `Kurang tepat (${cur.ans}).`;
        }
        if (score > (bestMap[level] || 0)) {
          bestMap[level] = score;
          safeSet(STORE, bestMap);
        }
        updateHud();
        showQuestion();
      });
      optsGrid.appendChild(b);
    });
  }

  function stop(msg = "") {
    if (timerId) { clearInterval(timerId); timerId = null; }
    running = false;
    optsGrid.textContent = "";
    startBtn.textContent = "Main Lagi";
    if (msg) note.textContent = msg;
  }

  function start() {
    stop();
    score = 0;
    streak = 0;
    running = true;
    endAt = Date.now() + DUR * 1000;
    barFill.style.width = "100%";
    startBtn.textContent = "Ulang";
    note.textContent = "Fokus santai!";
    updateHud();
    showQuestion();

    timerId = setInterval(() => {
      if (!card.isConnected) { stop(); return; }
      const left = Math.max(0, endAt - Date.now());
      barFill.style.width = `${(left / (DUR * 1000)) * 100}%`;
      if (left <= 0) {
        stop(`Waktu habis! Skor akhir: ${score}.`);
        promptEl.textContent = `Selesai: ${score} poin`;
      }
    }, 100);
  }

  startBtn.addEventListener("click", start);
  const onVis = () => {
    if (!card.isConnected) { document.removeEventListener("visibilitychange", onVis); return; }
    if (document.hidden && running) stop("Permainan dijeda saat halaman ditinggalkan.");
  };
  document.addEventListener("visibilitychange", onVis);

  updateHud();
  return { card, stop: () => { if (running) stop("Permainan dihentikan."); } };
}

export const EXTRA_GAMES = [
  { id: "g2048", label: "2048 Mini", build: buildGame2048 },
  { id: "ttt", label: "Tic-Tac-Toe", build: buildTicTacToe },
  { id: "pattern", label: "Tebak Pola", build: buildPatternGame },
  { id: "qmath", label: "Hitung Cepat", build: buildQuickMath }
];
