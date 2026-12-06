const KEY = "dzili_maskot_v1";
const STAGE_NAMES = ["tunas kecil", "berdaun", "berkuncup", "berbunga"];
const INK = "#3B1724";
const LEAF = 'fill="#8CC9A8" stroke="#4F9A74" stroke-width="1.5" stroke-linejoin="round"';
const stroke = (c, w) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"`;
const BLUSH = '<ellipse cx="-28" cy="8" rx="7" ry="4.5" fill="#FF6E97"/><ellipse cx="28" cy="8" rx="7" ry="4.5" fill="#FF6E97"/>';
const SPARK = 'points="0,-7 2,-2 7,0 2,2 0,7 -2,2 -7,0 -2,-2" fill="#FFE08A" stroke="#E0B84A" stroke-width="1"';

function dayKey() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      days: Math.max(0, Number(p.days) || 0),
      last: typeof p.last === "string" ? p.last : "",
      taps: Math.max(0, Number(p.taps) || 0),
      stage: Number.isInteger(p.stage) ? p.stage : null
    };
  } catch {
    return { days: 0, last: "", taps: 0, stage: null };
  }
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}
function stageOf(days) {
  return days >= 14 ? 3 : days >= 7 ? 2 : days >= 3 ? 1 : 0;
}
function timeMood() {
  const h = new Date().getHours();
  return h >= 21 || h < 4 ? "sleepy" : "happy";
}
function timeLines() {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return ["Pagi! Semangat ya hari ini.", "Sudah sarapan belum?"];
  if (h >= 11 && h < 15) return ["Jangan lupa minum air putih.", "Istirahat sebentar juga boleh."];
  if (h >= 15 && h < 18) return ["Sore! Sedikit lagi kok.", "Stretching dulu, yuk."];
  if (h >= 18 && h < 21) return ["Malam ini santai saja, ya.", "Kamu sudah berjuang hari ini."];
  return ["Sudah larut. Jangan begadang, ya.", "Zzz… aku ngantuk."];
}

function sproutSvg(stage) {
  if (stage === 0) {
    return `<path d="M0 -42 Q0 -47 2 -53" ${stroke("#4F9A74", 3)}/>` +
      `<path d="M2 -53 q-9 0 -12 -8 q9 -1 12 8z" ${LEAF}/>` +
      `<path d="M2 -53 q8 -1 11 -9 q-9 0 -11 9z" ${LEAF}/>`;
  }
  let s = `<path d="M0 -42 Q0 -50 2 -58" ${stroke("#4F9A74", 3)}/>` +
    `<path d="M2 -58 q-16 0 -20 -14 q16 -2 20 14z" ${LEAF}/>` +
    `<path d="M2 -58 q14 -2 18 -16 q-16 0 -18 16z" ${LEAF}/>`;
  if (stage === 2) {
    s += '<ellipse cx="2" cy="-68" rx="5" ry="8" fill="#FF6E97" stroke="#DD3163" stroke-width="1.2"/>';
  }
  if (stage === 3) {
    const petal = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#FF6E97" stroke="#DD3163" stroke-width="1"/>`;
    s += petal(2, -76) + petal(9, -71) + petal(6, -63) + petal(-2, -63) + petal(-5, -71) +
      '<circle cx="2" cy="-69" r="4" fill="#FFE08A" stroke="#E0B84A" stroke-width="1"/>';
  }
  return s;
}

function faceSvg(mood) {
  if (mood === "grin") {
    return `<path d="M-22 -2 Q-16 -10 -10 -2" ${stroke(INK, 2.5)}/><path d="M10 -2 Q16 -10 22 -2" ${stroke(INK, 2.5)}/>` +
      BLUSH + `<path d="M-11 4 Q0 25 11 4z" fill="#C81E4E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  if (mood === "sneeze") {
    const eye = 'fill="none" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
    return `<path d="M-23 -8 L-12 -3 L-23 2" ${eye}/><path d="M23 -8 L12 -3 L23 2" ${eye}/>` +
      BLUSH + `<ellipse cx="0" cy="11" rx="6" ry="7" fill="#C81E4E" stroke="${INK}" stroke-width="2"/>` +
      '<ellipse class="dzm-drop" cx="12" cy="16" rx="2.6" ry="3.4" fill="#BFE3F5" stroke="#8BB8D4" stroke-width="1"/>' +
      '<ellipse class="dzm-drop" cx="20" cy="22" rx="2.2" ry="3" fill="#BFE3F5" stroke="#8BB8D4" stroke-width="1" style="animation-delay:.08s"/>' +
      '<ellipse class="dzm-drop" cx="18" cy="9" rx="2" ry="2.8" fill="#BFE3F5" stroke="#8BB8D4" stroke-width="1" style="animation-delay:.16s"/>';
  }
  if (mood === "yawn") {
    return `<path d="M-22 -3 Q-16 3 -10 -3" ${stroke(INK, 2.5)}/><path d="M10 -3 Q16 3 22 -3" ${stroke(INK, 2.5)}/>` +
      BLUSH + `<ellipse cx="0" cy="13" rx="6.5" ry="9" fill="#C81E4E" stroke="${INK}" stroke-width="2"/>`;
  }
  if (mood === "sing") {
    return `<path d="M-22 -2 Q-16 -10 -10 -2" ${stroke(INK, 2.5)}/><path d="M10 -2 Q16 -10 22 -2" ${stroke(INK, 2.5)}/>` +
      BLUSH + `<ellipse cx="0" cy="11" rx="3.4" ry="4" fill="#C81E4E" stroke="${INK}" stroke-width="1.6"/>` +
      '<text class="dzm-note" x="44" y="-34" font-size="18" font-weight="700" fill="#DD3163" font-family="sans-serif">&#9834;</text>' +
      '<text class="dzm-note" x="52" y="-52" font-size="14" font-weight="700" fill="#FF6E97" font-family="sans-serif" style="animation-delay:.9s">&#9835;</text>';
  }
  if (mood === "sleepy") {
    return `<path d="M-22 -3 Q-16 3 -10 -3" ${stroke(INK, 2.5)}/><path d="M10 -3 Q16 3 22 -3" ${stroke(INK, 2.5)}/>` +
      BLUSH + `<ellipse cx="0" cy="12" rx="3" ry="3.5" fill="${INK}"/>` +
      '<text x="44" y="-30" font-size="12" font-weight="700" fill="#845666" font-family="sans-serif">z</text>' +
      '<text x="53" y="-44" font-size="12" font-weight="700" fill="#845666" font-family="sans-serif">Z</text>';
  }
  if (mood === "proud") {
    return `<path d="M-22 -2 Q-16 -10 -10 -2" ${stroke(INK, 2.5)}/><path d="M10 -2 Q16 -10 22 -2" ${stroke(INK, 2.5)}/>` +
      BLUSH + `<path d="M-8 6 Q0 22 8 6z" fill="#C81E4E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
      `<polygon transform="translate(-58,-30)" ${SPARK}/><polygon transform="translate(54,-24) scale(0.7)" ${SPARK}/>`;
  }
  return `<g class="dzm-eye"><circle cx="-16" cy="-4" r="4.5" fill="${INK}"/><circle cx="-14.5" cy="-5.5" r="1.5" fill="#fff"/></g>` +
    `<g class="dzm-eye"><circle cx="16" cy="-4" r="4.5" fill="${INK}"/><circle cx="17.5" cy="-5.5" r="1.5" fill="#fff"/></g>` +
    BLUSH + `<path d="M-7 8 Q0 15 7 8" ${stroke(INK, 2.5)}/>`;
}

function svgFor(stage, mood) {
  const sp = sproutSvg(stage);
  const sprout = mood === "sleepy" || mood === "yawn" ? `<g transform="rotate(25 0 -42)">${sp}</g>` : sp;
  return '<svg viewBox="-70 -90 140 146" aria-hidden="true" focusable="false">' + sprout +
    '<ellipse cx="-16" cy="44" rx="9" ry="5" fill="#FF6E97" stroke="#DD3163" stroke-width="2"/>' +
    '<ellipse cx="16" cy="44" rx="9" ry="5" fill="#FF6E97" stroke="#DD3163" stroke-width="2"/>' +
    '<ellipse cx="0" cy="0" rx="46" ry="42" fill="#FFA2BF" stroke="#DD3163" stroke-width="2"/>' +
    faceSvg(mood) + "</svg>";
}

function injectStyle() {
  if (document.getElementById("dzili-maskot-style")) return;
  const s = document.createElement("style");
  s.id = "dzili-maskot-style";
  s.textContent = `
.dzm-wrap{position:fixed;left:0;top:0;z-index:20;pointer-events:none}
.dzm-wrap.dzm-snap{transition:left .25s cubic-bezier(.34,1.56,.64,1),top .25s ease}
.dzm-btn{pointer-events:auto;display:block;width:84px;height:88px;padding:0;margin:0;border:0;background:none;cursor:grab;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none}
.dzm-wrap.dzm-drag .dzm-btn{cursor:grabbing}
.dzm-btn svg{width:100%;height:100%;display:block;overflow:visible;transform-origin:50% 92%;animation:dzm-breathe 4s ease-in-out infinite}
.dzm-eye{transform-box:fill-box;transform-origin:center;animation:dzm-blink 5s infinite}
.dzm-bubble{position:absolute;right:0;bottom:100%;width:max-content;max-width:min(210px,70vw);margin-bottom:4px;padding:8px 12px;border-radius:14px 14px 4px 14px;background:var(--card,#fff);color:var(--text,#3B1724);border:1px solid var(--border,rgba(221,49,99,.16));font-size:13px;line-height:1.35;box-shadow:0 6px 18px rgba(221,49,99,.15);opacity:0;transform:translateY(6px) scale(.96);transition:opacity .2s,transform .2s;pointer-events:none}
.dzm-bubble.dzm-show{opacity:1;transform:none}
.dzm-wrap.dzm-left .dzm-bubble{right:auto;left:0;border-radius:14px 14px 14px 4px}
.dzm-wrap.dzm-top .dzm-bubble{bottom:auto;top:100%;margin:4px 0 0}
.dzm-btn.dzm-pop{animation:dzm-pop .55s cubic-bezier(.34,1.56,.64,1)}
.dzm-btn.dzm-sway,.dzm-btn.dzm-inhale,.dzm-btn.dzm-sneeze,.dzm-btn.dzm-yawn,.dzm-btn.dzm-bob{transform-origin:50% 92%}
.dzm-btn.dzm-sway{animation:dzm-sway 2.8s ease-in-out}
.dzm-btn.dzm-inhale{animation:dzm-inhale 1s ease-in forwards}
.dzm-btn.dzm-sneeze{animation:dzm-sneeze 1.1s cubic-bezier(.2,.9,.3,1.2)}
.dzm-btn.dzm-yawn{animation:dzm-yawn 2.6s ease-in-out}
.dzm-btn.dzm-bob{animation:dzm-bob 1.2s ease-in-out 3}
.dzm-note{animation:dzm-note 2.4s ease-out infinite;transform-box:fill-box}
.dzm-drop{animation:dzm-drop .7s ease-out both;transform-box:fill-box}
@keyframes dzm-sway{0%,100%{transform:rotate(0)}15%{transform:rotate(-7deg)}40%{transform:rotate(7deg)}65%{transform:rotate(-5deg)}85%{transform:rotate(4deg)}}
@keyframes dzm-inhale{0%{transform:scale(1)}100%{transform:scale(1.08,1.1) translateY(-3px)}}
@keyframes dzm-sneeze{0%{transform:scale(1.08,1.1) translateY(-3px)}22%{transform:scale(1.14,.84) translateY(4px) rotate(7deg)}45%{transform:scale(.97,1.04) rotate(-3deg)}100%{transform:none}}
@keyframes dzm-yawn{0%,100%{transform:scale(1)}40%,65%{transform:scale(1.06,1.1) translateY(-3px)}}
@keyframes dzm-bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-5px) rotate(3deg)}}
@keyframes dzm-note{0%{transform:translate(0,6px);opacity:0}20%{opacity:1}100%{transform:translate(4px,-18px);opacity:0}}
@keyframes dzm-drop{0%{transform:translate(-6px,0) scale(.5);opacity:0}30%{opacity:1}100%{transform:translate(10px,4px) scale(1);opacity:0}}
@keyframes dzm-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,.97)}}
@keyframes dzm-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes dzm-pop{0%{transform:translateY(0) scale(1)}30%{transform:translateY(-14px) scale(1.08,.94)}60%{transform:translateY(0) scale(.95,1.06)}100%{transform:translateY(0) scale(1)}}
.dzm-btn{transition:transform .3s ease,opacity .3s ease}
.dzm-wrap.dzm-peek .dzm-btn{transform:translateX(60%);opacity:.8}
.dzm-wrap.dzm-peek.dzm-left .dzm-btn{transform:translateX(-60%)}
.dzm-wrap.dzm-drag .dzm-btn{transform:none;opacity:1;transition:none}
@media (prefers-reduced-motion:reduce){.dzm-btn{transition:none}}
@media (prefers-reduced-motion:reduce){.dzm-btn svg,.dzm-eye,.dzm-btn.dzm-pop{animation:none}}
`;
  document.head.appendChild(s);
}

const PREFS_KEY = "dzili_maskot_prefs_v1";
function loadMaskotPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {};
    return { show: p.show !== false, idle: p.idle !== false };
  } catch {
    return { show: true, idle: true };
  }
}

export function mountMaskot(host) {
  if (!host || host.querySelector(".dzm-wrap")) return;
  injectStyle();
  const st = load();
  const today = dayKey();
  const newDay = st.last !== today;
  if (newDay) { st.days += 1; st.last = today; }
  const stage = stageOf(st.days);
  const grew = st.stage !== null && stage > st.stage;
  st.stage = stage;
  save(st);

  const wrap = document.createElement("div");
  wrap.className = "dzm-wrap";
  const bubble = document.createElement("div");
  bubble.className = "dzm-bubble";
  bubble.setAttribute("role", "status");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "dzm-btn";
  btn.setAttribute("aria-label", "Maskot Dzili. Ketuk untuk menyapa.");
  wrap.append(bubble, btn);
  host.appendChild(wrap);

  const POS_KEY = "dzili_maskot_pos_v1";
  const M = 8;
  const NAV_GAP = 76;
  let side = "r";
  let yf = null;
  let suppressUntil = 0;
  let drag = null;
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || "null");
    if (p && (p.s === "l" || p.s === "r") && Number.isFinite(p.y)) { side = p.s; yf = p.y; }
  } catch {}
  const place = (animate) => {
    const w = btn.offsetWidth || 84;
    const h = btn.offsetHeight || 88;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let top = yf === null ? vh - h - 84 : yf * vh;
    top = Math.min(Math.max(M, vh - h - NAV_GAP), Math.max(M, top));
    wrap.classList.toggle("dzm-left", side === "l");
    wrap.classList.toggle("dzm-top", top < 90);
    wrap.classList.toggle("dzm-snap", !!animate);
    wrap.style.left = (side === "l" ? M : vw - w - M) + "px";
    wrap.style.top = top + "px";
  };
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const r = wrap.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false };
    try { btn.setPointerCapture(e.pointerId); } catch {}
  });
  btn.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      wrap.classList.remove("dzm-snap");
      wrap.classList.add("dzm-drag");
      bubble.classList.remove("dzm-show");
    }
    const w = btn.offsetWidth;
    const h = btn.offsetHeight;
    const x = Math.min(window.innerWidth - w - M, Math.max(M, e.clientX - drag.dx));
    const y = Math.min(window.innerHeight - h - NAV_GAP, Math.max(M, e.clientY - drag.dy));
    wrap.style.left = x + "px";
    wrap.style.top = y + "px";
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    wrap.classList.remove("dzm-drag");
    if (!moved) return;
    suppressUntil = Date.now() + 400;
    const r = wrap.getBoundingClientRect();
    side = r.left + r.width / 2 < window.innerWidth / 2 ? "l" : "r";
    yf = r.top / window.innerHeight;
    try { localStorage.setItem(POS_KEY, JSON.stringify({ s: side, y: yf })); } catch {}
    place(true);
  };
  btn.addEventListener("pointerup", endDrag);
  btn.addEventListener("pointercancel", endDrag);
  window.addEventListener("resize", () => place(false));
  place(false);


  let mood = timeMood();
  let tB = null;
  let tM = null;
  let taps = 0;
  const draw = () => { btn.innerHTML = svgFor(stage, mood); };
  const say = (text, ms) => {
    bubble.textContent = text;
    bubble.classList.add("dzm-show");
    clearTimeout(tB);
    tB = setTimeout(() => bubble.classList.remove("dzm-show"), ms || 2800);
  };
  const react = (text, ms) => {
    mood = "proud";
    draw();
    btn.classList.remove("dzm-pop");
    void btn.offsetWidth;
    btn.classList.add("dzm-pop");
    say(text, ms);
    clearTimeout(tM);
    tM = setTimeout(() => { mood = timeMood(); draw(); }, 1800);
  };

  btn.addEventListener("click", () => {
    if (Date.now() < suppressUntil) return;
    taps += 1;
    st.taps += 1;
    save(st);
    if (taps % 10 === 0) return react("Aduh, aku pusing! Hehe.");
    if (taps % 7 === 0) return react("Aku " + STAGE_NAMES[stage] + ", hari ke-" + st.days + " bersamamu.", 3600);
    const lines = timeLines().concat(["Hehe, geli!", "Aku di sini, nih.", "Kamu sudah hebat hari ini.", "Tarik napas dulu, yuk."]);
    react(lines[Math.floor(Math.random() * lines.length)]);
  });

  setInterval(() => {
    if (mood === "proud" || busy) return;
    const m = timeMood();
    if (m !== mood) { mood = m; draw(); }
  }, 60000);

  draw();
  const P = loadMaskotPrefs();
  let busy = false;
  let idleT = null;
  let steps = [];
  const FAST = location.hash === "#maskot-test";
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const IDLE_CLS = ["dzm-sway", "dzm-inhale", "dzm-sneeze", "dzm-yawn", "dzm-bob"];
  const setMood = (m) => { mood = m; draw(); };
  const later = (fn, ms) => { steps.push(setTimeout(fn, ms)); };
  const schedule = (kind) => {
    clearTimeout(idleT);
    const r = Math.random();
    let ms = 30000 + r * 30000;
    if (kind === "first") ms = 12000 + r * 8000;
    if (kind === "retry") ms = 6000 + r * 4000;
    if (FAST) ms = 4000 + r * 3000;
    idleT = setTimeout(run, ms);
  };
  const finish = () => {
    steps = [];
    busy = false;
    btn.classList.remove(...IDLE_CLS);
    setMood(timeMood());
    schedule();
  };
  const cancelIdle = () => {
    steps.forEach(clearTimeout);
    steps = [];
    if (busy) {
      busy = false;
      btn.classList.remove(...IDLE_CLS);
      setMood(timeMood());
    }
    if (!reduceMotion) schedule();
  };
  const actions = {
    grin() {
      setMood("grin");
      btn.classList.add("dzm-sway");
      later(finish, 2900);
    },
    sneeze() {
      say("Ha... ha...", 900);
      btn.classList.add("dzm-inhale");
      later(() => {
        btn.classList.remove("dzm-inhale");
        btn.classList.add("dzm-sneeze");
        setMood("sneeze");
        say("Hatsyiii!", 1500);
      }, 1000);
      later(() => {
        setMood(timeMood());
        say("Hehe, maaf ya.", 1800);
      }, 2300);
      later(finish, 4200);
    },
    yawn() {
      setMood("yawn");
      btn.classList.add("dzm-yawn");
      say("Hoaaam...", 2200);
      later(finish, 2800);
    },
    sing() {
      setMood("sing");
      btn.classList.add("dzm-bob");
      later(finish, 3700);
    }
  };
  const pick = () => {
    const h = new Date().getHours();
    let pool;
    if (timeMood() === "sleepy") {
      pool = ["yawn", "yawn", "sneeze"];
    } else {
      pool = ["grin", "grin", "sneeze", "sing"];
      if (h >= 15) pool.push("sing");
      if (h >= 20) pool.push("yawn", "yawn");
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const run = () => {
    const ok = !busy && !drag && !document.hidden && mood !== "proud" &&
      !bubble.classList.contains("dzm-show") && wrap.getClientRects().length > 0;
    if (!P.idle || !P.show) { schedule(); return; }
    if (!ok) { schedule("retry"); return; }
    busy = true;
    actions[pick()]();
  };
  btn.addEventListener("pointerdown", cancelIdle);
  if (!reduceMotion) schedule("first");
  const CTRL = "button, a, input, select, textarea, label, [role=button]";
  const blockedAt = (left, top, w, h) => {
    const pts = [[0.25, 0.2], [0.75, 0.2], [0.5, 0.5], [0.25, 0.8], [0.75, 0.8]];
    for (const q of pts) {
      const els = document.elementsFromPoint(left + w * q[0], top + h * q[1]);
      for (const el of els) {
        if (!el.closest || wrap.contains(el) || el.closest("nav")) continue;
        if (el.closest(CTRL)) return true;
      }
    }
    return false;
  };
  const dodge = () => {
    try {
      if (drag || document.hidden || !P.show || !wrap.getClientRects().length) return;
      const w = btn.offsetWidth || 84;
      const h = btn.offsetHeight || 88;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxTop = Math.max(M, vh - h - NAV_GAP);
      const base = Math.min(maxTop, Math.max(M, yf === null ? vh - h - 84 : yf * vh));
      const xs = side === "l" ? [M, vw - w - M] : [vw - w - M, M];
      for (const dy of [0, -110, 110, -220, 220]) {
        const top = Math.min(maxTop, Math.max(M, base + dy));
        for (const x of xs) {
          if (blockedAt(x, top, w, h)) continue;
          const curL = parseFloat(wrap.style.left);
          const curT = parseFloat(wrap.style.top);
          if (Math.abs(curL - x) > 1 || Math.abs(curT - top) > 1) {
            wrap.classList.add("dzm-snap");
            wrap.classList.toggle("dzm-left", x <= vw / 2);
            wrap.classList.toggle("dzm-top", top < 90);
            wrap.style.left = x + "px";
            wrap.style.top = top + "px";
          }
          return;
        }
      }
    } catch {}
  };
  let dodgeT = null;
  const scheduleDodge = (ms) => {
    clearTimeout(dodgeT);
    dodgeT = setTimeout(dodge, ms || 200);
  };
  let peekT = null;
  window.addEventListener("scroll", () => {
    if (drag || !wrap.getClientRects().length) return;
    wrap.classList.add("dzm-peek");
    clearTimeout(peekT);
    peekT = setTimeout(() => {
      wrap.classList.remove("dzm-peek");
      scheduleDodge(150);
    }, 1200);
  }, { passive: true });
  document.addEventListener("click", () => scheduleDodge(600), true);
  window.addEventListener("resize", () => scheduleDodge(300));
  scheduleDodge(1800);
  wrap.style.display = P.show ? "" : "none";
  window.addEventListener("dzili:maskot-prefs", (e) => {
    const d = (e && e.detail) || {};
    if (typeof d.show === "boolean") P.show = d.show;
    if (typeof d.idle === "boolean") P.idle = d.idle;
    wrap.style.display = P.show ? "" : "none";
    if (!P.show || !P.idle) cancelIdle();
    if (P.show) place(false);
    if (d.resetPos) {
      try { localStorage.removeItem(POS_KEY); } catch {}
      side = "r";
      yf = null;
      place(true);
    }
  });

  const REACT = {
    focus: ["Sesi fokus selesai! Keren banget.", "Kamu berhasil fokus. Minum air dulu, ya.", "Satu sesi lagi beres. Bangga!"],
    task: ["Satu tugas beres!", "Yes, tugas selesai! Kamu hebat.", "Centang lagi. Mantap!"],
    cookie: ["Kue terbuka! Semoga hari ini beruntung.", "Ooh, penasaran isinya apa, ya?", "Semoga pesannya pas buat hari ini."],
    happy: ["Ikut senang! Simpan momen ini, ya.", "Yeay, hari yang menyenangkan!"],
    calm: ["Tenang itu bagus. Aku ikut adem.", "Pertahankan ritme tenang ini, ya."],
    meh: ["Hari biasa juga oke. Pelan-pelan saja.", "Tidak apa-apa biasa saja hari ini."]
  };
  const SOFT = { tired: "Istirahat dulu, ya. Aku temani.", sad: "Aku di sini, ya. Pelan-pelan saja." };
  window.addEventListener("dzili:maskot", (e) => {
    const d = (e && e.detail) || {};
    if (d.type === "mood" && SOFT[d.mood]) {
      cancelIdle();
      if (d.mood === "tired") {
        setMood("sleepy");
        clearTimeout(tM);
        tM = setTimeout(() => { setMood(timeMood()); }, 4000);
      }
      say(SOFT[d.mood], 4200);
      return;
    }
    const list = REACT[d.type === "mood" ? d.mood : d.type];
    if (!Array.isArray(list)) return;
    cancelIdle();
    let msg = list[Math.floor(Math.random() * list.length)];
    if (d.type === "focus" && Number(d.minutes) > 0) msg = "Sesi " + Math.round(Number(d.minutes)) + " menit selesai! Keren banget.";
    react(msg, 3600);
  });

  setTimeout(() => {
    if (grew) react("Aku tumbuh jadi " + STAGE_NAMES[stage] + "!", 4000);
    else if (newDay) say("Hari ke-" + st.days + " bersama Dzili!", 3200);
  }, 1200);
}
