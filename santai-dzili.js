const KEY = "dzili_santai_v1";
const EMOJI = ["\u{1F338}", "\u{1F33F}", "\u2B50", "\u{1F497}", "\u{1F340}", "\u{1F319}", "\u{1F98B}", "\u{1F353}"];
const PAIRS = 6;

function h(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}
function shuffle(a) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
function fmt(s) {
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    const m = p.mem && typeof p.mem === "object" ? p.mem : {};
    return {
      mem: {
        plays: Math.max(0, Number(m.plays) || 0),
        bestMoves: Number(m.bestMoves) > 0 ? Number(m.bestMoves) : 0,
        bestSec: Number(m.bestSec) > 0 ? Number(m.bestSec) : 0
      },
      breath: Math.max(0, Number(p.breath) || 0)
    };
  } catch {
    return { mem: { plays: 0, bestMoves: 0, bestSec: 0 }, breath: 0 };
  }
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

function injectStyle() {
  if (document.getElementById("dzili-santai-style")) return;
  const s = document.createElement("style");
  s.id = "dzili-santai-style";
  s.textContent = `
.dzs-wrap{display:grid;gap:14px;width:100%;align-content:start}
.dzs-card{background:var(--card,#fff);border:1px solid var(--border,rgba(221,49,99,.16));border-radius:20px;padding:16px;display:grid;gap:12px}
.dzs-title{margin:0;font-size:17px;color:var(--text,#3B1724)}
.dzs-sub{margin:0;font-size:13px;color:var(--muted,#845666)}
.dzs-row{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.dzs-btn{padding:9px 18px;border-radius:999px;border:1px solid var(--border,#ddd);background:transparent;color:var(--text,#3B1724);font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation}
.dzs-btn.dzs-main{background:var(--primary,#DD3163);border-color:transparent;color:#fff}
.dzs-stats{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:13px;color:var(--muted,#845666)}
.dzs-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.dzs-tile{aspect-ratio:1;perspective:600px;border:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dzs-in{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .35s}
.dzs-tile.open .dzs-in,.dzs-tile.done .dzs-in{transform:rotateY(180deg)}
.dzs-face{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;font-size:28px}
.dzs-back{background:linear-gradient(135deg,var(--flamingo,#FF6E97),var(--primary,#DD3163));color:#fff;font-size:20px;font-weight:700}
.dzs-front{background:var(--card,#fff);border:2px solid var(--border,#f1c0d0);transform:rotateY(180deg)}
.dzs-tile.done .dzs-front{background:var(--dz-sage-soft,rgba(140,201,168,.28));border-color:var(--dz-sage,#8CC9A8)}
.dzs-msg{min-height:1.3em;margin:0;font-size:13px;color:var(--text,#3B1724);text-align:center}
.dzs-stage{height:190px;display:flex;align-items:center;justify-content:center}
.dzs-orb{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,var(--pastel,#FFA2BF) 45%,var(--flamingo,#FF6E97) 100%);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;text-shadow:0 1px 3px rgba(0,0,0,.25);transform:scale(1);transition:transform 4s ease-in-out}
.dzs-orb.in,.dzs-orb.hold{transform:scale(1.45)}
.dzs-orb.out{transform:scale(1)}
@media (prefers-reduced-motion:reduce){.dzs-in{transition:none}.dzs-orb{transition:none!important}}
`;
  document.head.appendChild(s);
}

function buildMemory(state) {
  const card = h("section", "dzs-card");
  const stats = h("div", "dzs-stats");
  const movesEl = h("span");
  const timeEl = h("span");
  const bestEl = h("span");
  stats.append(movesEl, timeEl, bestEl);
  const grid = h("div", "dzs-grid");
  const msg = h("p", "dzs-msg");
  const row = h("div", "dzs-row");
  const again = h("button", "dzs-btn dzs-main", "Acak ulang");
  again.type = "button";
  row.appendChild(again);
  card.append(h("h3", "dzs-title", "Memory match"), h("p", "dzs-sub", "Cari semua pasangan kartu. Santai saja, tidak ada batas waktu."), stats, grid, msg, row);

  let first = null;
  let lock = false;
  let moves = 0;
  let matched = 0;
  let t0 = 0;
  let elapsed = 0;
  let timer = null;

  const renderStats = () => {
    movesEl.textContent = "Langkah: " + moves;
    timeEl.textContent = "Waktu: " + fmt(elapsed);
    const m = state.mem;
    bestEl.textContent = m.bestMoves ? "Rekor: " + m.bestMoves + " langkah, " + fmt(m.bestSec) : "Rekor: belum ada";
  };
  const stopTimer = () => { clearInterval(timer); timer = null; };
  const tick = () => {
    if (!card.isConnected) { stopTimer(); return; }
    elapsed = Math.floor((Date.now() - t0) / 1000);
    renderStats();
  };
  const win = () => {
    stopTimer();
    elapsed = Math.floor((Date.now() - t0) / 1000);
    const m = state.mem;
    m.plays += 1;
    const better = !m.bestMoves || moves < m.bestMoves || (moves === m.bestMoves && elapsed < m.bestSec);
    if (better) { m.bestMoves = moves; m.bestSec = elapsed; }
    save(state);
    msg.textContent = (better ? "Rekor baru! " : "Selesai! ") + moves + " langkah dalam " + fmt(elapsed) + ".";
    renderStats();
  };
  const flip = (tile) => {
    if (lock || tile.classList.contains("open") || tile.classList.contains("done")) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(tick, 1000); }
    tile.classList.add("open");
    if (!first) { first = tile; return; }
    const a = first;
    first = null;
    moves += 1;
    if (a.dataset.sym === tile.dataset.sym) {
      a.classList.remove("open");
      a.classList.add("done");
      tile.classList.remove("open");
      tile.classList.add("done");
      matched += 1;
      renderStats();
      if (matched === PAIRS) win();
      return;
    }
    lock = true;
    renderStats();
    setTimeout(() => {
      a.classList.remove("open");
      tile.classList.remove("open");
      lock = false;
    }, 750);
  };
  const newGame = () => {
    stopTimer();
    first = null;
    lock = false;
    moves = 0;
    matched = 0;
    t0 = 0;
    elapsed = 0;
    msg.textContent = "";
    const pool = shuffle(EMOJI).slice(0, PAIRS);
    const deck = shuffle(pool.concat(pool));
    grid.textContent = "";
    deck.forEach((sym) => {
      const tile = h("button", "dzs-tile");
      tile.type = "button";
      tile.dataset.sym = sym;
      tile.setAttribute("aria-label", "Kartu");
      const inner = h("span", "dzs-in");
      inner.append(h("span", "dzs-face dzs-back", "?"), h("span", "dzs-face dzs-front", sym));
      tile.appendChild(inner);
      tile.addEventListener("click", () => flip(tile));
      grid.appendChild(tile);
    });
    renderStats();
  };
  again.addEventListener("click", newGame);
  newGame();
  return card;
}

function buildBreath(state) {
  const card = h("section", "dzs-card");
  const stage = h("div", "dzs-stage");
  const orb = h("div", "dzs-orb", "Siap?");
  stage.appendChild(orb);
  const info = h("p", "dzs-msg", state.breath ? "Sudah " + state.breath + " sesi napas. Bagus." : "");
  const row = h("div", "dzs-row");
  const btn = h("button", "dzs-btn dzs-main", "Mulai");
  btn.type = "button";
  row.appendChild(btn);
  card.append(h("h3", "dzs-title", "Tarik napas"), h("p", "dzs-sub", "Ikuti bulatannya: tarik 4 detik, tahan 4 detik, hembuskan 6 detik. Empat putaran."), stage, info, row);

  let running = false;
  let cycle = 0;
  let timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const stop = (text) => {
    running = false;
    timers.forEach(clearTimeout);
    timers = [];
    orb.style.transitionDuration = "0.6s";
    orb.className = "dzs-orb";
    orb.textContent = "Siap?";
    btn.textContent = "Mulai";
    if (text) info.textContent = text;
  };
  const alive = () => running && card.isConnected && card.getClientRects().length > 0;
  const phase = (cls, label, sec, next) => {
    if (!alive()) { stop(); return; }
    orb.style.transitionDuration = (cls === "hold" ? 0.3 : sec) + "s";
    orb.className = "dzs-orb " + cls;
    orb.textContent = label;
    later(next, sec * 1000);
  };
  const round = () => {
    cycle += 1;
    info.textContent = "Putaran " + cycle + " dari 4";
    phase("in", "Tarik", 4, () => phase("hold", "Tahan", 4, () => phase("out", "Hembuskan", 6, () => {
      if (cycle >= 4) {
        state.breath += 1;
        save(state);
        stop("Selesai. Semoga lebih tenang sekarang.");
      } else {
        round();
      }
    })));
  };
  btn.addEventListener("click", () => {
    if (running) { stop("Dihentikan. Kapan saja boleh mulai lagi."); return; }
    running = true;
    cycle = 0;
    btn.textContent = "Berhenti";
    round();
  });
  return { card, stop };
}

export function mountSantai(panel) {
  injectStyle();
  const state = load();
  panel.textContent = "";
  const wrap = h("div", "dzs-wrap");
  const head = h("section", "dzs-card");
  head.append(h("h2", "dzs-title", "Santai"), h("p", "dzs-sub", "Waktunya istirahat. Tidak ada yang dinilai di sini."));
  const breath = buildBreath(state);
  wrap.append(head, buildMemory(state), breath.card);
  panel.appendChild(wrap);
  return { refresh() { breath.stop(); } };
}
