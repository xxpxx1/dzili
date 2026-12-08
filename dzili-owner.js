import { loadDziliPrefs, saveDziliPrefs } from "./pengaturan-dzili.js?v=55";

const OWNER_SALT = "a9eb81bc3786b264feac0034e863647d";
const OWNER_HASH = "e019f46ec16ad26a6149ea6ba1dd8cdd52e9163ec56a406353891863aaca77a2";
const ITER = 150000;
const TAPS = 5;
const TAP_GAP = 1200;

async function derive(code) {
  const enc = new TextEncoder();
  const salt = Uint8Array.from(OWNER_SALT.match(/../g).map((x) => parseInt(x, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function mk(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function injectStyle() {
  if (document.getElementById("dzili-owner-style")) return;
  const s = document.createElement("style");
  s.id = "dzili-owner-style";
  s.textContent = `
.dz-own-back{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(59,23,36,.45)}
.dz-own-box{width:100%;max-width:360px;background:var(--card,#fff);color:var(--text,#3B1724);border:1px solid var(--border,rgba(221,49,99,.16));border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px}
.dz-own-box h3{margin:0;font-size:16px}
.dz-own-box input,.dz-own-box textarea{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--border,#ddd);font:inherit;background:#fff;color:inherit}
.dz-own-box textarea{min-height:96px;resize:vertical}
.dz-own-msg{margin:0;min-height:1.2em;font-size:13px;color:var(--muted,#845666)}
.dz-own-row{display:flex;gap:8px;justify-content:flex-end}
.dz-own-row button{padding:9px 16px;border-radius:12px;border:1px solid var(--border,#ddd);background:transparent;color:inherit;font:inherit;cursor:pointer}
.dz-own-row button.dz-own-ok{background:var(--primary,#DD3163);border-color:transparent;color:#fff}
`;
  document.head.appendChild(s);
}

function modal(title) {
  injectStyle();
  const back = mk("div", "dz-own-back");
  const box = mk("div", "dz-own-box");
  box.appendChild(mk("h3", "", title));
  back.appendChild(box);
  document.body.appendChild(back);
  return { box, close: () => back.remove() };
}

function openEditor(banner) {
  const m = modal("Ucapan beranda");
  const ta = mk("textarea");
  ta.maxLength = 180;
  ta.value = loadDziliPrefs().bannerMessage;
  const msg = mk("p", "dz-own-msg", "Kosongkan lalu simpan untuk memakai teks bawaan.");
  const row = mk("div", "dz-own-row");
  const cancel = mk("button", "", "Batal");
  const save = mk("button", "dz-own-ok", "Simpan");
  cancel.type = "button";
  save.type = "button";
  row.append(cancel, save);
  m.box.append(ta, msg, row);
  ta.focus();
  cancel.addEventListener("click", m.close);
  save.addEventListener("click", () => {
    if (!saveDziliPrefs({ bannerMessage: ta.value })) {
      msg.textContent = "Gagal menyimpan.";
      return;
    }
    banner.textContent = loadDziliPrefs().bannerMessage;
    m.close();
  });
}

function askCode(onOk) {
  const m = modal("Mode pemilik");
  const input = mk("input");
  input.type = "password";
  input.autocomplete = "off";
  input.placeholder = "Kode rahasia";
  const msg = mk("p", "dz-own-msg");
  const row = mk("div", "dz-own-row");
  const cancel = mk("button", "", "Batal");
  const ok = mk("button", "dz-own-ok", "Buka");
  cancel.type = "button";
  ok.type = "button";
  row.append(cancel, ok);
  m.box.append(input, msg, row);
  input.focus();
  cancel.addEventListener("click", m.close);
  const submit = async () => {
    if (!(window.crypto && crypto.subtle)) {
      msg.textContent = "Butuh koneksi aman (HTTPS).";
      return;
    }
    ok.disabled = true;
    msg.textContent = "Memeriksa...";
    let good = false;
    try {
      good = (await derive(input.value)) === OWNER_HASH;
    } catch {
      good = false;
    }
    if (good) {
      m.close();
      onOk();
      return;
    }
    await new Promise((r) => setTimeout(r, 900));
    msg.textContent = "Kode salah.";
    input.value = "";
    ok.disabled = false;
  };
  ok.addEventListener("click", submit);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });
}

export function attachOwnerEdit(banner) {
  if (!banner) return;
  banner.style.touchAction = "manipulation";
  banner.style.userSelect = "none";
  banner.style.webkitUserSelect = "none";
  let count = 0;
  let timer = null;
  banner.addEventListener("click", () => {
    count += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { count = 0; }, TAP_GAP);
    if (count >= TAPS) {
      count = 0;
      clearTimeout(timer);
      if (document.querySelector(".dz-own-back")) return;
      askCode(() => openEditor(banner));
    }
  });
}
