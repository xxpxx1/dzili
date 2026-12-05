const PREF_KEY = "dzili_prefs_v1";
const FOCUS_KEY = "dzili_focus_v1";
const DEFAULT_BANNER =
  "Semangat kuliahnya hari ini! Jaga ritme fokus, simpan rumus di Binder, dan jangan lupa istirahat cukup.";

function el(tag, className = "", text = "") {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text) n.textContent = text;
  return n;
}

function cleanName(v) {
  if (typeof v !== "string") return "Dzili";
  const s = v.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 40);
  return s || "Dzili";
}

function cleanBanner(v) {
  if (typeof v !== "string") return DEFAULT_BANNER;
  const s = v.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 180);
  return s || DEFAULT_BANNER;
}

export function loadDziliPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) {
      return { studentName: "Dzili", dailyTargetMin: 75, bannerMessage: DEFAULT_BANNER };
    }
    const p = JSON.parse(raw);
    return {
      studentName: cleanName(p?.studentName),
      dailyTargetMin: Number.isFinite(Number(p?.dailyTargetMin))
        ? Math.max(15, Math.min(600, Math.round(Number(p.dailyTargetMin))))
        : 75,
      bannerMessage: cleanBanner(p?.bannerMessage)
    };
  } catch {
    return { studentName: "Dzili", dailyTargetMin: 75, bannerMessage: DEFAULT_BANNER };
  }
}

export function saveDziliPrefs(prefs) {
  try {
    const current = loadDziliPrefs();
    localStorage.setItem(
      PREF_KEY,
      JSON.stringify({
        studentName: cleanName(prefs?.studentName ?? current.studentName),
        dailyTargetMin: Math.max(
          15,
          Math.min(600, Math.round(Number(prefs?.dailyTargetMin ?? current.dailyTargetMin ?? 75)))
        ),
        bannerMessage: cleanBanner(prefs?.bannerMessage ?? current.bannerMessage)
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function createSettingsModal(onSaved) {
  const backdrop = el("div", "dzili-set-backdrop");
  backdrop.hidden = true;

  const box = el("div", "dzili-set-box");
  const head = el("div", "dzili-calc-head");
  head.appendChild(el("h3", "", "Pengaturan Dzili"));
  const closeBtn = el("button", "dzili-calc-close", "✕");
  closeBtn.type = "button";
  head.appendChild(closeBtn);

  const form = el("form", "dzili-set-form");

  const nameLabel = el("label", "dzili-set-label", "Nama Panggilan");
  const nameInput = el("input", "dzili-input");
  nameInput.maxLength = 40;
  nameInput.required = true;

  const bannerLabel = el("label", "dzili-set-label", "Ucapan / Banner Beranda");
  const bannerInput = el("input", "dzili-input");
  bannerInput.maxLength = 180;
  bannerInput.placeholder = DEFAULT_BANNER;

  const targetLabel = el("label", "dzili-set-label", "Target Fokus Harian (menit)");
  const targetInput = el("input", "dzili-input");
  targetInput.type = "number";
  targetInput.min = "15";
  targetInput.max = "600";
  targetInput.step = "5";

  const statusText = el("p", "dzili-set-status");

  const btnRow = el("div", "dzili-set-actions");
  const resetFocusBtn = el("button", "dzili-btn-ghost", "Reset Statistik Fokus");
  resetFocusBtn.type = "button";
  const saveBtn = el("button", "dzili-btn-primary", "Simpan");
  saveBtn.type = "submit";
  btnRow.append(resetFocusBtn, saveBtn);

  const mkKey = "dzili_maskot_prefs_v1";
  const mkLoad = () => {
    try {
      const p = JSON.parse(localStorage.getItem(mkKey) || "{}") || {};
      return { show: p.show !== false, idle: p.idle !== false };
    } catch {
      return { show: true, idle: true };
    }
  };
  const mkApply = (patch) => {
    const cur = Object.assign(mkLoad(), patch);
    try { localStorage.setItem(mkKey, JSON.stringify({ show: cur.show, idle: cur.idle })); } catch {}
    try { window.dispatchEvent(new CustomEvent("dzili:maskot-prefs", { detail: cur })); } catch {}
  };
  const maskotBox = el("div");
  maskotBox.style.cssText = "display:grid;gap:8px;margin-top:4px";
  maskotBox.appendChild(el("label", "dzili-set-label", "Maskot Dzili"));
  const mkRow = (label, key) => {
    const row = el("label");
    row.style.cssText = "display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer";
    const cb = el("input");
    cb.type = "checkbox";
    cb.checked = mkLoad()[key];
    cb.style.cssText = "width:18px;height:18px;flex:none;accent-color:#DD3163";
    cb.addEventListener("change", () => mkApply({ [key]: cb.checked }));
    row.append(cb, el("span", "", label));
    return row;
  };
  const mkReset = el("button", "dzili-btn-ghost", "Kembalikan posisi maskot");
  mkReset.type = "button";
  mkReset.addEventListener("click", () => {
    mkApply({ resetPos: true });
    statusText.textContent = "Posisi maskot dikembalikan.";
  });
  maskotBox.append(mkRow("Tampilkan maskot", "show"), mkRow("Maskot beraksi sendiri", "idle"), mkReset);
  form.append(
    nameLabel,
    nameInput,
    targetLabel,
    targetInput,
    maskotBox,
    statusText,
    btnRow
  );
  box.append(head, form);
  backdrop.appendChild(box);
  document.body.appendChild(backdrop);

  function close() {
    backdrop.hidden = true;
    statusText.textContent = "";
  }

  function open() {
    const cur = loadDziliPrefs();
    nameInput.value = cur.studentName;
    bannerInput.value = cur.bannerMessage;
    targetInput.value = String(cur.dailyTargetMin);
    statusText.textContent = "";
    backdrop.hidden = false;
    nameInput.focus();
  }

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });

  resetFocusBtn.addEventListener("click", () => {
    if (!window.confirm("Reset riwayat sesi, streak, dan grafik waktu fokus?")) return;
    try {
      localStorage.removeItem(FOCUS_KEY);
      statusText.textContent = "Statistik fokus direset.";
      if (typeof onSaved === "function") onSaved(loadDziliPrefs());
    } catch {
      statusText.textContent = "Gagal mereset statistik fokus.";
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nextPrefs = {
      studentName: cleanName(nameInput.value),
      bannerMessage: cleanBanner(bannerInput.value),
      dailyTargetMin: Math.max(15, Math.min(600, Math.round(Number(targetInput.value || 75))))
    };
    saveDziliPrefs(nextPrefs);
    try {
      const rawFocus = localStorage.getItem(FOCUS_KEY);
      if (rawFocus) {
        const pf = JSON.parse(rawFocus);
        if (pf && typeof pf === "object") {
          pf.dailyTargetMin = nextPrefs.dailyTargetMin;
          localStorage.setItem(FOCUS_KEY, JSON.stringify(pf));
        }
      }
    } catch {}
    if (typeof onSaved === "function") onSaved(nextPrefs);
    close();
  });

  return { open, close };
}
