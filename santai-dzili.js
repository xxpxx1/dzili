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
.dzs-quota{font-size:13px;color:var(--primary,#DD3163)}
.dzs-cookie{display:grid;justify-items:center;gap:8px;width:100%;padding:18px 10px;border:2px dashed var(--border,#f1c0d0);border-radius:18px;background:var(--dz-butter-soft,rgba(255,224,138,.3));cursor:pointer;font:inherit;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dzs-cookie:disabled{opacity:.7;cursor:default}
.dzs-cookie.empty{opacity:.6}
.dzs-cookie-art{display:block;font-size:64px;line-height:1}
.dzs-cookie-hint{font-size:13px;color:var(--muted,#845666);text-align:center}
.dzs-dots{display:flex;gap:6px}
.dzs-dot{display:block;width:10px;height:10px;border-radius:50%;background:var(--border,#f1c0d0)}
.dzs-dot.on{background:var(--primary,#DD3163)}
.dzs-cookie.wobble .dzs-cookie-art{animation:dzs-wobble .45s ease}
.dzs-fortune{display:grid;gap:10px;padding:14px;border-radius:16px;background:var(--dz-lavender-soft,rgba(199,182,242,.25));border:1px solid var(--border,#f1c0d0)}
.dzs-fortune[hidden]{display:none}
.dzs-fortune-text{margin:0;font-size:15px;line-height:1.5;color:var(--text,#3B1724)}
@keyframes dzs-wobble{0%,100%{transform:rotate(0)}25%{transform:rotate(-12deg) scale(1.08)}60%{transform:rotate(10deg) scale(1.08)}}
.dzs-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--border,#f1c0d0);font:inherit;background:#fff;color:inherit}
.dzs-moods{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.dzs-mood{display:grid;justify-items:center;gap:2px;padding:8px 2px;border-radius:14px;border:2px solid transparent;background:var(--primary-soft,rgba(255,162,191,.3));font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dzs-mood.on{border-color:var(--primary,#DD3163);background:var(--card,#fff)}
.dzs-mood-e{font-size:26px;line-height:1}
.dzs-mood-t{font-size:11px;color:var(--muted,#845666)}
.dzs-month{font-size:15px;color:var(--text,#3B1724)}
.dzs-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.dzs-wd{text-align:center;font-size:11px;color:var(--muted,#845666)}
.dzs-day{aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;line-height:1.1;padding:0;border-radius:10px;border:2px solid transparent;background:transparent;font:inherit;font-size:12px;color:var(--text,#3B1724);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dzs-dn{font-size:11px}
.dzs-de{font-size:16px}
.dzs-day:has(.dzs-de) .dzs-dn{font-size:9px;color:var(--muted,#845666)}
.dzs-day.today{border-color:var(--primary,#DD3163)}
.dzs-day.sel{background:var(--primary-soft,rgba(255,162,191,.3))}
.dzs-day:disabled{opacity:.3;cursor:default}
.dzs-hud{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--muted,#845666)}
.dzs-play{position:relative;height:300px;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#fff7fa 0%,#ffe9f0 100%);border:1px solid var(--border,#f1c0d0);touch-action:pan-y;user-select:none;-webkit-user-select:none}
.dzs-play.playing{touch-action:none}
.dzs-item{position:absolute;top:0;left:0;font-size:26px;line-height:1;will-change:transform;pointer-events:none}
.dzs-me{position:absolute;bottom:6px;left:50%;width:64px;height:66px;margin-left:-32px;will-change:transform;pointer-events:none}
.dzs-me svg{width:100%;height:100%;display:block;overflow:visible}
.dzs-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;text-align:center;background:rgba(255,255,255,.85)}
.dzs-over[hidden]{display:none}
.dzs-pop{position:absolute;font-weight:700;font-size:15px;pointer-events:none;animation:dzs-up .7s ease-out forwards}
@keyframes dzs-up{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-26px)}}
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

const COOKIE_KEY = "dzili_cookie_v1";

function injectPatchStyle() {
  if (document.getElementById("dzs-patch-style")) return;
  const st = document.createElement("style");
  st.id = "dzs-patch-style";
  st.textContent = [
    ".dzs-tag{display:inline-block;width:fit-content;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#ffe4ee;color:#c81e53}",
    ".dzs-cookie-meta{font-size:11px;color:#7a4960;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}",
    ".dzs-link-btn{border:0;background:transparent;color:#c81e53;font-size:11px;font-weight:700;cursor:pointer;text-decoration:underline;padding:0}",
    ".dzs-game-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".dzs-game-chip{padding:6px 11px;border-radius:999px;border:1px solid #f1c0d0;background:#fff;color:#5c3246;font-size:12px;font-weight:600;cursor:pointer}",
    ".dzs-game-chip.on{background:#dd3163;border-color:#dd3163;color:#fff}",
    ".dzs-game-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}",
    ".dzs-game-slot{display:grid;gap:0}",
    ".dzs-game-slot>.dzs-card{margin:0}"
  ].join("\n");
  document.head.appendChild(st);
}

function cookieDayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function cookieSlot() {
  return new Date().getHours() < 15 ? "Sesi Pagi\u2013Siang" : "Sesi Sore\u2013Malam";
}
function clampLeft(v) {
  return Math.max(0, Math.min(3, Math.round(Number(v))));
}
function loadCookie(api) {
  const day = cookieDayKey();
  const slot = cookieSlot();
  try {
    const raw = localStorage.getItem(COOKIE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") {
        if (p.day === day && p.slot === slot && Number.isFinite(Number(p.left))) {
          return { day, slot, left: clampLeft(p.left) };
        }
        return { day, slot, left: 3 };
      }
    }
  } catch {}
  let left = 3;
  try {
    const s = api && typeof api.seed === "function" ? api.seed() : null;
    if (s && s.slot === slot && Number.isFinite(Number(s.left))) left = clampLeft(s.left);
  } catch {}
  return { day, slot, left };
}
function saveCookie(c) {
  try { localStorage.setItem(COOKIE_KEY, JSON.stringify({ day: c.day, slot: c.slot, left: c.left })); } catch {}
}

function buildCookie() {
  injectPatchStyle();
  const card = h("section", "dzs-card");
  const head = h("div", "dzs-row");
  const slotEl = h("span", "dzs-sub");
  const quotaEl = h("strong", "dzs-quota");
  head.append(slotEl, quotaEl);

  const metaRow = h("div", "dzs-cookie-meta");
  const progressEl = h("span", "", "Koleksi terbuka: memuat...");
  const resetDeckBtn = h("button", "dzs-link-btn", "Acak ulang koleksi");
  resetDeckBtn.type = "button";
  resetDeckBtn.hidden = true;
  metaRow.append(progressEl, resetDeckBtn);

  const stage = h("button", "dzs-cookie");
  stage.type = "button";
  stage.setAttribute("aria-label", "Ketuk kue keberuntungan 3 kali");
  const art = h("span", "dzs-cookie-art", "\u{1F960}");
  const hint = h("span", "dzs-cookie-hint", "Memuat kue...");
  const dots = h("span", "dzs-dots");
  const dotEls = [0, 1, 2].map(() => h("i", "dzs-dot"));
  dotEls.forEach((d) => dots.appendChild(d));
  stage.append(art, hint, dots);
  stage.disabled = true;

  const box = h("div", "dzs-fortune");
  box.hidden = true;
  const tagEl = h("span", "dzs-tag");
  tagEl.hidden = true;
  const text = h("p", "dzs-fortune-text");
  const nextBtn = h("button", "dzs-btn", "Kue berikutnya");
  nextBtn.type = "button";
  nextBtn.hidden = true;
  box.append(tagEl, text, nextBtn);
  card.append(h("h3", "dzs-title", "Kue keberuntungan"), head, metaRow, stage, box);

  let api = null;
  let bank = null;
  let c = { day: cookieDayKey(), slot: cookieSlot(), left: 3 };
  let taps = 0;
  slotEl.textContent = c.slot;

  const showProgress = () => {
    if (!bank) return;
    const p = bank.getProgress();
    progressEl.textContent = `Koleksi unik terbuka: ${p.opened}/${p.total} materi`;
    resetDeckBtn.hidden = p.opened < 5;
  };
  const showHead = () => {
    slotEl.textContent = c.slot;
    quotaEl.textContent = "Sisa sesi ini: " + c.left + "/3 kue";
    showProgress();
  };
  const resetStage = () => {
    taps = 0;
    art.textContent = "\u{1F960}";
    dotEls.forEach((d) => d.classList.remove("on"));
    stage.classList.toggle("empty", c.left <= 0);
    hint.textContent = c.left > 0
      ? "Ketuk kuenya 3x untuk membuka isi"
      : "Kuota kue di sesi ini sudah habis. Coba lagi di sesi berikutnya!";
  };

  resetDeckBtn.addEventListener("click", () => {
    if (!bank) return;
    bank.reset();
    showProgress();
    hint.textContent = c.left > 0 ? "Urutan koleksi diacak ulang. Ketuk kuenya 3x!" : hint.textContent;
  });

  stage.addEventListener("click", () => {
    if (!bank || !box.hidden) return;
    if (c.day !== cookieDayKey() || c.slot !== cookieSlot()) {
      c = loadCookie(api);
      showHead();
      resetStage();
    }
    stage.classList.remove("wobble");
    void stage.offsetWidth;
    stage.classList.add("wobble");
    if (c.left <= 0) { resetStage(); return; }
    taps += 1;
    dotEls.forEach((d, i) => d.classList.toggle("on", i < taps));
    if (taps < 3) { hint.textContent = "Ketuk lagi " + (3 - taps) + "x (" + taps + "/3)"; return; }

    let picked = null;
    try { picked = bank.next(); } catch { picked = null; }
    if (!picked || !picked.text) {
      taps = 0;
      dotEls.forEach((d) => d.classList.remove("on"));
      hint.textContent = "Kue gagal dibuka. Coba lagi.";
      return;
    }

    c.left = Math.max(0, c.left - 1);
    saveCookie(c);
    taps = 0;
    art.textContent = "\u2728";
    hint.textContent = picked.cycleReset ? "Semua koleksi habis dibuka, siklus baru dimulai!" : "Kue terbuka!";
    if (picked.tag) {
      tagEl.textContent = picked.tag;
      tagEl.hidden = false;
    } else {
      tagEl.hidden = true;
    }
    text.textContent = picked.text;
    try { window.dispatchEvent(new CustomEvent("dzili:maskot", { detail: { type: "cookie" } })); } catch {}
    box.hidden = false;
    nextBtn.hidden = c.left <= 0;
    showHead();
  });

  nextBtn.addEventListener("click", () => {
    if (c.left <= 0) return;
    box.hidden = true;
    nextBtn.hidden = true;
    resetStage();
  });

  const refresh = () => {
    if (!bank) return;
    const prevKey = `${c.day}|${c.slot}`;
    c = loadCookie(api);
    showHead();
    if (`${c.day}|${c.slot}` !== prevKey || box.hidden) {
      box.hidden = true;
      nextBtn.hidden = true;
      resetStage();
    }
  };

  Promise.all([
    import("./fokus-produktivitas.js?v=58"),
    import("./src/fortune-bank.js")
  ])
    .then(([mod, bankMod]) => {
      if (!mod || !mod.dziliFortune || !bankMod?.createFortuneBank) throw new Error("API kue tidak ditemukan");
      api = mod.dziliFortune;
      bank = bankMod.createFortuneBank(Array.isArray(api.items) ? api.items : []);
      c = loadCookie(api);
      showHead();
      stage.disabled = false;
      resetStage();
    })
    .catch(() => { hint.textContent = "Kue belum bisa dimuat. Muat ulang halaman."; });

  return { card, refresh };
}

const MOOD_KEY = "dzili_mood_v1";
const MOODS = [
  { k: "happy", e: "\u{1F604}", t: "Senang" },
  { k: "calm", e: "\u{1F642}", t: "Tenang" },
  { k: "meh", e: "\u{1F610}", t: "Biasa" },
  { k: "tired", e: "\u{1F62B}", t: "Lelah" },
  { k: "sad", e: "\u{1F614}", t: "Sedih" }
];
const MOOD_LINES = {
  happy: "Senang mendengarnya. Simpan momen ini baik-baik.",
  calm: "Tenang itu bagus. Pertahankan ritmenya.",
  meh: "Hari yang biasa-biasa juga berharga.",
  tired: "Terima kasih sudah jujur. Istirahat itu bukan kemalasan.",
  sad: "Terima kasih sudah jujur. Hari yang berat juga bagian dari perjalanan. Kalau terasa berat terus, ceritakan ke orang yang kamu percaya."
};
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function isoDay(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function dayLabel(iso) {
  const p = iso.split("-").map(Number);
  const dt = new Date(p[0], p[1] - 1, p[2]);
  return DAYS[dt.getDay()] + ", " + p[2] + " " + MONTHS[p[1] - 1];
}
function moodLoad() {
  const out = {};
  try {
    const raw = JSON.parse(localStorage.getItem(MOOD_KEY) || "{}");
    if (raw && typeof raw === "object") {
      for (const [d, v] of Object.entries(raw)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d) && v && typeof v === "object" && MOODS.some((x) => x.k === v.m)) {
          out[d] = { m: v.m, n: typeof v.n === "string" ? v.n.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 140) : "" };
        }
      }
    }
  } catch {}
  return out;
}
function moodSave(map) {
  try { localStorage.setItem(MOOD_KEY, JSON.stringify(map)); return true; } catch { return false; }
}

function buildMood() {
  const card = h("section", "dzs-card");
  const sub = h("p", "dzs-sub");
  const picks = h("div", "dzs-moods");
  let pick = null;
  const pickBtns = MOODS.map((mm) => {
    const b = h("button", "dzs-mood");
    b.type = "button";
    b.dataset.k = mm.k;
    b.setAttribute("aria-label", mm.t);
    b.append(h("span", "dzs-mood-e", mm.e), h("span", "dzs-mood-t", mm.t));
    b.addEventListener("click", () => {
      pick = mm.k;
      pickBtns.forEach((x) => x.classList.toggle("on", x.dataset.k === pick));
    });
    picks.appendChild(b);
    return b;
  });
  const note = h("input", "dzs-input");
  note.type = "text";
  note.maxLength = 140;
  note.placeholder = "Satu kalimat tentang harimu (boleh kosong)";
  const row = h("div", "dzs-row");
  const saveBtn = h("button", "dzs-btn dzs-main", "Simpan");
  saveBtn.type = "button";
  row.appendChild(saveBtn);
  const msg = h("p", "dzs-msg");

  const nav = h("div", "dzs-row");
  const prev = h("button", "dzs-btn", "\u2039");
  const next = h("button", "dzs-btn", "\u203A");
  prev.type = "button";
  next.type = "button";
  prev.setAttribute("aria-label", "Bulan sebelumnya");
  next.setAttribute("aria-label", "Bulan berikutnya");
  const monthEl = h("strong", "dzs-month");
  nav.append(prev, monthEl, next);
  const cal = h("div", "dzs-cal");
  const stats = h("p", "dzs-sub");
  card.append(h("h3", "dzs-title", "Jurnal mood"), sub, picks, note, row, msg, nav, cal, stats);

  let data = moodLoad();
  let today = isoDay(new Date());
  let sel = today;
  let view = new Date();
  view = new Date(view.getFullYear(), view.getMonth(), 1);

  const renderForm = () => {
    const e = data[sel];
    pick = e ? e.m : null;
    note.value = e ? e.n : "";
    pickBtns.forEach((b) => b.classList.toggle("on", b.dataset.k === pick));
    sub.textContent = sel === today ? "Bagaimana harimu hari ini?" : "Catatan untuk " + dayLabel(sel) + ". Boleh diisi atau diubah.";
    msg.textContent = "";
  };
  const renderCal = () => {
    cal.textContent = "";
    WD.forEach((w) => cal.appendChild(h("span", "dzs-wd", w)));
    const y = view.getFullYear();
    const mo = view.getMonth();
    const lead = (new Date(y, mo, 1).getDay() + 6) % 7;
    const days = new Date(y, mo + 1, 0).getDate();
    for (let i = 0; i < lead; i++) cal.appendChild(h("span"));
    const counts = {};
    let total = 0;
    for (let d = 1; d <= days; d++) {
      const iso = y + "-" + String(mo + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      const e = data[iso];
      const b = h("button", "dzs-day" + (iso === today ? " today" : "") + (iso === sel ? " sel" : ""));
      b.type = "button";
      b.append(h("span", "dzs-dn", String(d)));
      if (e) {
        const mm = MOODS.find((x) => x.k === e.m);
        if (mm) b.appendChild(h("span", "dzs-de", mm.e));
        counts[e.m] = (counts[e.m] || 0) + 1;
        total += 1;
      }
      if (iso > today) b.disabled = true;
      b.addEventListener("click", () => { sel = iso; renderForm(); renderCal(); });
      cal.appendChild(b);
    }
    monthEl.textContent = MONTHS[mo] + " " + y;
    next.disabled = (y + "-" + String(mo + 1).padStart(2, "0")) >= today.slice(0, 7);
    let top = "";
    let best = 0;
    MOODS.forEach((x) => {
      if ((counts[x.k] || 0) > best) { best = counts[x.k]; top = " \u00B7 paling sering: " + x.e + " " + x.t; }
    });
    stats.textContent = total ? "Tercatat bulan ini: " + total + " hari" + top : "Belum ada catatan bulan ini.";
  };

  prev.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderCal(); });
  next.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderCal(); });
  saveBtn.addEventListener("click", () => {
    if (!pick) { msg.textContent = "Pilih dulu mood-nya."; return; }
    const n = note.value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 140);
    data[sel] = { m: pick, n };
    if (!moodSave(data)) { msg.textContent = "Gagal menyimpan."; return; }
    msg.textContent = MOOD_LINES[pick];
    try { window.dispatchEvent(new CustomEvent("dzili:maskot", { detail: { type: "mood", mood: pick } })); } catch {}
    renderCal();
  });
  const refresh = () => {
    const t = isoDay(new Date());
    if (t !== today) {
      if (sel === today) sel = t;
      today = t;
      view = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      renderForm();
      renderCal();
    }
  };
  renderForm();
  renderCal();
  return { card, refresh };
}

const CATCH_KEY = "dzili_catch_v1";
const CATCH_DUR = 40;
const ME_SVG = '<svg viewBox="-60 -86 120 142" aria-hidden="true">' +
  '<path d="M0 -42 Q0 -50 2 -58" fill="none" stroke="#4F9A74" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M2 -58 q-16 0 -20 -14 q16 -2 20 14z" fill="#8CC9A8" stroke="#4F9A74" stroke-width="1.5" stroke-linejoin="round"/>' +
  '<path d="M2 -58 q14 -2 18 -16 q-16 0 -18 16z" fill="#8CC9A8" stroke="#4F9A74" stroke-width="1.5" stroke-linejoin="round"/>' +
  '<ellipse cx="-16" cy="44" rx="9" ry="5" fill="#FF6E97" stroke="#DD3163" stroke-width="2"/>' +
  '<ellipse cx="16" cy="44" rx="9" ry="5" fill="#FF6E97" stroke="#DD3163" stroke-width="2"/>' +
  '<ellipse cx="0" cy="0" rx="46" ry="42" fill="#FFA2BF" stroke="#DD3163" stroke-width="2"/>' +
  '<circle cx="-16" cy="-4" r="4.5" fill="#3B1724"/><circle cx="16" cy="-4" r="4.5" fill="#3B1724"/>' +
  '<circle cx="-14.5" cy="-5.5" r="1.5" fill="#fff"/><circle cx="17.5" cy="-5.5" r="1.5" fill="#fff"/>' +
  '<ellipse cx="-28" cy="8" rx="7" ry="4.5" fill="#FF6E97"/><ellipse cx="28" cy="8" rx="7" ry="4.5" fill="#FF6E97"/>' +
  '<path d="M-7 8 Q0 15 7 8" fill="none" stroke="#3B1724" stroke-width="2.5" stroke-linecap="round"/></svg>';

function catchLoad() {
  try {
    const p = JSON.parse(localStorage.getItem(CATCH_KEY) || "{}") || {};
    return { best: Math.max(0, Number(p.best) || 0), plays: Math.max(0, Number(p.plays) || 0) };
  } catch {
    return { best: 0, plays: 0 };
  }
}
function catchSave(c) {
  try { localStorage.setItem(CATCH_KEY, JSON.stringify(c)); } catch {}
}

function buildCatch() {
  const rec = catchLoad();
  const card = h("section", "dzs-card");
  const hud = h("div", "dzs-hud");
  const scoreEl = h("span");
  const timeEl = h("span");
  const bestEl = h("span");
  hud.append(scoreEl, timeEl, bestEl);
  const area = h("div", "dzs-play");
  area.setAttribute("role", "button");
  area.setAttribute("aria-label", "Area permainan Tangkap Kelopak");
  const me = h("div", "dzs-me");
  me.innerHTML = ME_SVG;
  const over = h("div", "dzs-over");
  const overText = h("p", "dzs-sub", "Geser jarimu di area ini untuk menggerakkan Dzili. Tangkap \u{1F338} (+1) dan \u2B50 (+3), hindari \u{1F342} (\u22122). Satu ronde " + CATCH_DUR + " detik.");
  const startBtn = h("button", "dzs-btn dzs-main", "Mulai");
  startBtn.type = "button";
  over.append(overText, startBtn);
  area.append(me, over);
  card.append(h("h3", "dzs-title", "Tangkap kelopak"), hud, area);

  let running = false;
  let raf = 0;
  let last = 0;
  let score = 0;
  let elapsed = 0;
  let spawnT = 0;
  let W = 0;
  let H = 0;
  let x = 0;
  let tx = 0;
  let items = [];

  const renderHud = () => {
    scoreEl.textContent = "Skor: " + score;
    timeEl.textContent = "Waktu: " + Math.ceil(Math.max(0, CATCH_DUR - elapsed)) + " d";
    bestEl.textContent = "Rekor: " + rec.best;
  };
  const clearItems = () => {
    items.forEach((i) => i.el.remove());
    items = [];
  };
  const popText = (txt, px, py, color) => {
    const p = h("span", "dzs-pop", txt);
    p.style.left = px + "px";
    p.style.top = py + "px";
    p.style.color = color;
    area.appendChild(p);
    setTimeout(() => p.remove(), 750);
  };
  const spawn = () => {
    const r = Math.random();
    const kind = r < 0.6 ? "petal" : r < 0.78 ? "star" : "leaf";
    const emo = kind === "petal" ? "\u{1F338}" : kind === "star" ? "\u2B50" : "\u{1F342}";
    const el = h("span", "dzs-item", emo);
    area.appendChild(el);
    const base = 90 + Math.random() * 70 + elapsed * 3;
    items.push({ el, kind, x: 20 + Math.random() * Math.max(10, W - 40), y: -30, v: kind === "star" ? base * 1.35 : base });
  };
  const collect = (it) => {
    let d = 1;
    let color = "#DD3163";
    if (it.kind === "star") { d = 3; color = "#B8860B"; }
    if (it.kind === "leaf") { d = -2; color = "#6b5b3a"; }
    score = Math.max(0, score + d);
    popText((d > 0 ? "+" : "\u2212") + Math.abs(d), it.x - 8, it.y - 6, color);
    if (d < 0) {
      try { if (navigator.vibrate) navigator.vibrate(15); } catch {}
    }
  };
  const endGame = (finished) => {
    if (!running) return;
    running = false;
    area.classList.remove("playing");
    cancelAnimationFrame(raf);
    clearItems();
    if (finished) {
      rec.plays += 1;
      const best = score > rec.best;
      if (best) rec.best = score;
      catchSave(rec);
      overText.textContent = (best ? "Rekor baru! " : "Selesai! ") + "Skormu " + score + ".";
      startBtn.textContent = "Main lagi";
    } else {
      elapsed = 0;
      overText.textContent = "Permainan dihentikan. Tekan Mulai untuk main lagi.";
      startBtn.textContent = "Mulai";
    }
    over.hidden = false;
    renderHud();
  };
  const frame = (ts) => {
    if (!running) return;
    if (!card.isConnected || !area.getClientRects().length || document.hidden) { endGame(false); return; }
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    elapsed += dt;
    x += (tx - x) * Math.min(1, dt * 14);
    me.style.transform = "translateX(" + (x - W / 2) + "px)";
    spawnT -= dt;
    if (spawnT <= 0) {
      spawn();
      spawnT = Math.max(0.35, 0.9 - elapsed * 0.012);
    }
    const meTop = H - 72;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.v * dt;
      it.el.style.transform = "translate(" + (it.x - 13) + "px," + it.y + "px)";
      if (it.y + 26 >= meTop + 8 && it.y <= meTop + 48 && Math.abs(it.x - x) < 36) {
        collect(it);
        it.el.remove();
        items.splice(i, 1);
      } else if (it.y > H) {
        it.el.remove();
        items.splice(i, 1);
      }
    }
    renderHud();
    if (elapsed >= CATCH_DUR) { endGame(true); return; }
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    W = area.clientWidth;
    H = area.clientHeight;
    score = 0;
    elapsed = 0;
    spawnT = 0.3;
    x = tx = W / 2;
    me.style.transform = "translateX(0px)";
    clearItems();
    over.hidden = true;
    running = true;
    area.classList.add("playing");
    renderHud();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const setTarget = (e) => {
    const r = area.getBoundingClientRect();
    tx = Math.min(W - 32, Math.max(32, e.clientX - r.left));
  };
  area.addEventListener("pointerdown", (e) => {
    if (!running) return;
    setTarget(e);
    try { area.setPointerCapture(e.pointerId); } catch {}
  });
  area.addEventListener("pointermove", (e) => {
    if (running && (e.pointerType !== "mouse" || e.buttons)) setTarget(e);
  });
  startBtn.addEventListener("click", start);
  document.addEventListener("visibilitychange", () => { if (document.hidden) endGame(false); });
  renderHud();
  return { card, stop: () => endGame(false) };
}

const GAME_PICK_KEY = "dzili_santai_game_v1";

function buildGameHub(state) {
  injectPatchStyle();
  const wrap = h("section", "dzs-card");
  wrap.style.display = "grid";
  wrap.style.gap = "10px";

  const head = h("div", "dzs-game-head");
  head.append(h("h3", "dzs-title", "Pilih Game Santai"));
  const shuffleBtn = h("button", "dzs-btn", "Acak Game");
  shuffleBtn.type = "button";
  head.appendChild(shuffleBtn);

  const bar = h("div", "dzs-game-bar");
  const slot = h("div", "dzs-game-slot");
  wrap.append(head, bar, slot);

  const GAMES = [
    { id: "catch", label: "Tangkap Kelopak", build: () => buildCatch() },
    { id: "memory", label: "Memory Match", build: () => ({ card: buildMemory(state), stop() {} }) },
    { id: "g2048", label: "2048 Mini", extra: true },
    { id: "ttt", label: "Tic-Tac-Toe", extra: true },
    { id: "pattern", label: "Tebak Pola", extra: true },
    { id: "qmath", label: "Hitung Cepat", extra: true }
  ];

  let extraPromise = null;
  const loadExtras = () => (extraPromise ||= import("./src/santai-games.js").then((m) => m.EXTRA_GAMES || []));

  let activeId = "catch";
  try {
    const saved = localStorage.getItem(GAME_PICK_KEY);
    if (saved && GAMES.some((g) => g.id === saved)) activeId = saved;
  } catch {}

  let activeGame = null;
  let token = 0;

  const chipBtns = GAMES.map((g) => {
    const b = h("button", "dzs-game-chip", g.label);
    b.type = "button";
    b.addEventListener("click", () => switchTo(g.id));
    bar.appendChild(b);
    return { id: g.id, b };
  });

  const syncChips = () => {
    chipBtns.forEach(({ id, b }) => b.classList.toggle("on", id === activeId));
  };

  async function switchTo(id) {
    const def = GAMES.find((g) => g.id === id) || GAMES[0];
    activeId = def.id;
    token += 1;
    const myToken = token;
    try { localStorage.setItem(GAME_PICK_KEY, activeId); } catch {}
    syncChips();

    if (activeGame && typeof activeGame.stop === "function") {
      try { activeGame.stop(); } catch {}
    }
    activeGame = null;
    slot.textContent = "";

    if (!def.extra) {
      activeGame = def.build();
      slot.appendChild(activeGame.card);
      return;
    }

    const loading = h("p", "dzs-sub", `Memuat ${def.label}...`);
    slot.appendChild(loading);
    try {
      const extras = await loadExtras();
      if (myToken !== token) return;
      const found = extras.find((e) => e.id === def.id);
      if (!found) throw new Error("Game tidak ditemukan");
      slot.textContent = "";
      activeGame = found.build();
      slot.appendChild(activeGame.card);
    } catch {
      if (myToken === token) loading.textContent = "Game belum bisa dimuat. Coba muat ulang halaman.";
    }
  }

  shuffleBtn.addEventListener("click", () => {
    const others = GAMES.filter((g) => g.id !== activeId);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) switchTo(pick.id);
  });

  switchTo(activeId);
  return {
    card: wrap,
    stop() {
      if (activeGame && typeof activeGame.stop === "function") {
        try { activeGame.stop(); } catch {}
      }
    }
  };
}

export function mountSantai(panel) {
  injectStyle();
  const state = load();
  panel.textContent = "";
  const wrap = h("div", "dzs-wrap");
  const head = h("section", "dzs-card");
  head.append(h("h2", "dzs-title", "Santai"), h("p", "dzs-sub", "Waktunya istirahat. Tidak ada yang dinilai di sini."));
  const gameHub = buildGameHub(state);
  const cookie = buildCookie();
  const mood = buildMood();
  wrap.append(head, cookie.card, mood.card, gameHub.card);
  panel.appendChild(wrap);
  return { refresh() { gameHub.stop(); cookie.refresh(); mood.refresh(); } };
}
