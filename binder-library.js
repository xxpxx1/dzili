import { runSafeOCR } from "./binder-ocr.js?v=57";

let mathBridgePromise = null;
function loadMathBridge() {
  if (!mathBridgePromise) {
    mathBridgePromise = import("./src/math-bridge.js");
  }
  return mathBridgePromise;
}

const DB_NAME = "dzili_binder_v2";
const DB_VERSION = 1;
const STORE = "notes";
const DRAFT_KEY = "dzili_bdr_draft_v1";

export const FOLDERS = ["Kalkulus", "Aljabar", "Statistika", "Geometri", "Analisis", "Umum"];
const SYMBOLS = ["∫", "∬", "∑", "∏", "∂", "∇", "Δ", "∞", "→", "lim", "dx", "dy", "≈", "≠"];
const BLOCK_BADGE_LABELS = {
  math_graph: "Grafik Fungsi",
  math_3d: "Bangun 3D",
  math_stats: "Statistika",
  math_sketch: "Papan Sketsa"
};

function cleanText(val, max = 12000) {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

function normFolder(f) {
  const s = cleanText(f, 40);
  return FOLDERS.includes(s) ? s : "Umum";
}

function saveDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {
    // Abaikan jika penyimpanan sesi penuh/dibatasi
  }
}

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (Date.now() - (parsed.savedAt || 0) > 30 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Abaikan
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("DB error"));
  });
}

async function loadNotes() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const list = (req.result || [])
          .filter((x) => x && typeof x.id === "string" && typeof x.title === "string")
          .map((x) => ({
            id: cleanText(x.id, 50),
            folder: normFolder(x.folder),
            title: cleanText(x.title, 150) || "Catatan",
            body: cleanText(x.body, 15000),
            ocr: cleanText(x.ocr, 10000),
            mathBlocks: Array.isArray(x.mathBlocks) ? x.mathBlocks.filter((b) => b && typeof b.type === "string") : [],
            favorite: Boolean(x.favorite),
            hasImage: Boolean(x.hasImage || (typeof x.imageData === "string" && x.imageData.startsWith("data:image/"))),
            imageData: typeof x.imageData === "string" && x.imageData.startsWith("data:image/") ? x.imageData : "",
            updatedAt: cleanText(x.updatedAt, 30) || new Date().toISOString().slice(0, 10)
          }))
          .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt.localeCompare(a.updatedAt));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function putNote(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function removeNote(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function compressImageToDataUrl(file, maxWidth = 1280, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          return reject(new Error("Canvas tidak tersedia."));
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string" && reader.result.startsWith("data:image/")) {
          resolve(reader.result);
        } else {
          reject(new Error("Gagal membaca file gambar."));
        }
      };
      reader.onerror = () => reject(new Error("Gagal memproses gambar."));
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  });
}

function dataUrlToJpegBlob(dataUrl) {
  try {
    const parts = String(dataUrl || "").split(",");
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const binStr = atob(parts[1]);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

function triggerBlobDownload(blob, filename) {
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

export async function downloadNoteImage(note) {
  if (!note) return false;
  const safeName = (note.title || "catatan-binder")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/^-+|-+$/g, "") || "catatan-binder";

  const hasRichContent = Boolean(
    (note.body && note.body.trim()) ||
    (note.ocr && note.ocr.trim()) ||
    (Array.isArray(note.mathBlocks) && note.mathBlocks.length > 0)
  );

  // Gabungkan teks, visual matematika, foto, dan OCR jika ada catatan tertulis
  let sourceDataUrl = "";
  if (hasRichContent || !note.imageData) {
    const bridge = await loadMathBridge();
    sourceDataUrl = await bridge.renderNoteToJpegDataUrl(note);
  } else {
    sourceDataUrl = note.imageData;
  }

  const blob = dataUrlToJpegBlob(sourceDataUrl);
  if (blob) {
    return triggerBlobDownload(blob, `${safeName}.jpg`);
  }
  const a = document.createElement("a");
  a.href = sourceDataUrl;
  a.download = `${safeName}.jpg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

export async function exportNoteToPDF(note) {
  const win = window.open("", "_blank", "width=780,height=900");
  if (!win) return;
  const doc = win.document;
  doc.title = `${note.title} - Dzili Binder`;

  const style = doc.createElement("style");
  style.textContent =
    "body{font-family:system-ui,sans-serif;padding:28px;color:#2b1420;line-height:1.5}" +
    ".meta{color:#ec3a68;font-weight:700;font-size:13px;margin-bottom:6px}" +
    "h1{margin:0 0 14px;font-size:22px}" +
    "pre{white-space:pre-wrap;background:#fff5f8;border:1px solid #f5c7d6;padding:14px;border-radius:12px;font-family:inherit}" +
    ".ocr-box{margin-top:16px}";
  doc.head.appendChild(style);

  const meta = doc.createElement("div");
  meta.className = "meta";
  meta.textContent = `Folder: ${note.folder} • Diperbarui: ${note.updatedAt}`;

  const h1 = doc.createElement("h1");
  h1.textContent = note.title;

  const bodyPre = doc.createElement("pre");
  bodyPre.textContent = note.body || "(Tidak ada isi catatan)";

  doc.body.append(meta, h1, bodyPre);

  if (note.mathBlocks && note.mathBlocks.length > 0) {
    const bridge = await loadMathBridge();
    await bridge.appendMathBlocksToPrintDoc(doc, note.mathBlocks);
  }

  let imgReady = Promise.resolve();
  if (note.imageData) {
    const imgWrap = doc.createElement("div");
    imgWrap.className = "ocr-box";
    const imgLabel = doc.createElement("div");
    imgLabel.className = "meta";
    imgLabel.textContent = "Lampiran Foto Catatan";
    const imgEl = doc.createElement("img");
    imgEl.alt = note.title || "Foto Catatan";
    imgEl.style.cssText = "max-width:100%;max-height:70vh;object-fit:contain;border-radius:10px;margin-top:8px;display:block";
    imgReady = new Promise((resolve) => {
      imgEl.onload = resolve;
      imgEl.onerror = resolve;
      setTimeout(resolve, 4000);
    });
    imgEl.src = note.imageData;
    imgWrap.append(imgLabel, imgEl);
    doc.body.appendChild(imgWrap);
  }

  if (note.ocr) {
    const ocrWrap = doc.createElement("div");
    ocrWrap.className = "ocr-box";
    const ocrLabel = doc.createElement("div");
    ocrLabel.className = "meta";
    ocrLabel.textContent = "Hasil Scan OCR";
    const ocrPre = doc.createElement("pre");
    ocrPre.textContent = note.ocr;
    ocrWrap.append(ocrLabel, ocrPre);
    doc.body.appendChild(ocrWrap);
  }

  win.focus();
  imgReady.then(() => win.print());
}

export function mountBinderLibrary(hostEl) {
  if (!hostEl) return null;
  let notes = [];
  let activeFolder = "Semua";
  let onlyFav = false;
  let searchQuery = "";
  let editingId = null;
  let pendingImageFlag = false;
  let pendingImageData = "";
  let pendingMathBlocks = [];
  let mathPanelInstance = null;

  hostEl.textContent = "";
  hostEl.className = "dzili-bdr-wrap";

  const topBar = el("div", "dzili-bdr-top");
  const searchInput = el("input", "dzili-input dzili-bdr-search");
  searchInput.type = "search";
  searchInput.placeholder = "Cari judul, rumus, atau hasil OCR...";

  const favToggle = el("button", "dzili-chip-btn", "★ Favorit");
  favToggle.type = "button";
  favToggle.addEventListener("click", () => {
    onlyFav = !onlyFav;
    favToggle.classList.toggle("is-active", onlyFav);
    render();
  });

  const newBtn = el("button", "dzili-btn-primary", "+ Lembar Baru");
  newBtn.type = "button";
  topBar.append(searchInput, favToggle, newBtn);

  const folderShelf = el("div", "dzili-folder-shelf");

  const editor = el("form", "dzili-bdr-form");
  editor.hidden = true;

  const folderSelect = el("select", "dzili-input");
  FOLDERS.forEach((f) => {
    const opt = el("option", "", `Folder: ${f}`);
    opt.value = f;
    folderSelect.appendChild(opt);
  });

  const titleInput = el("input", "dzili-input");
  titleInput.placeholder = "Judul materi / bab (mis. Integral Lipat Dua)";
  titleInput.required = true;

  const toolRow = el("div", "dzili-bdr-tools");

  const photoOnlyInput = el("input", "dzili-file-hidden");
  photoOnlyInput.type = "file";
  photoOnlyInput.accept = "image/*";
  photoOnlyInput.setAttribute("capture", "environment");

  const ocrCameraInput = el("input", "dzili-file-hidden");
  ocrCameraInput.type = "file";
  ocrCameraInput.accept = "image/*";
  ocrCameraInput.setAttribute("capture", "environment");

  const ocrGalleryInput = el("input", "dzili-file-hidden");
  ocrGalleryInput.type = "file";
  ocrGalleryInput.accept = "image/png,image/jpeg,image/webp";

  const cameraBtn = el("button", "dzili-btn-ghost", "Kamera");
  cameraBtn.type = "button";

  const ocrBtn = el("button", "dzili-btn-ghost", "OCR");
  ocrBtn.type = "button";

  const ocrSourceBox = el("div", "dzili-bdr-tools");
  ocrSourceBox.hidden = true;

  const ocrFromCamBtn = el("button", "dzili-chip-btn", "Kamera OCR");
  ocrFromCamBtn.type = "button";

  const ocrFromGalleryBtn = el("button", "dzili-chip-btn", "Galeri OCR");
  ocrFromGalleryBtn.type = "button";

  ocrSourceBox.append(ocrFromCamBtn, ocrFromGalleryBtn);

  const statusNote = el("span", "dzili-bdr-status");
  toolRow.append(
    cameraBtn,
    ocrBtn,
    photoOnlyInput,
    ocrCameraInput,
    ocrGalleryInput,
    statusNote
  );

  // Pratinjau lampiran foto di dalam editor agar catatan & foto bisa disimpan bersama
  const photoPreviewBox = document.createElement("div");
  photoPreviewBox.hidden = true;
  photoPreviewBox.style.cssText =
    "background:#ffffff;border:1px solid #f5c7d6;border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:6px;";

  const photoPreviewHead = document.createElement("div");
  photoPreviewHead.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:8px;";

  const photoPreviewLabel = document.createElement("span");
  photoPreviewLabel.textContent = "Lampiran Foto Terpasang";
  photoPreviewLabel.style.cssText = "font-size:12px;font-weight:700;color:#ec3a68;";

  const removePhotoBtn = document.createElement("button");
  removePhotoBtn.type = "button";
  removePhotoBtn.className = "dzili-btn-mini";
  removePhotoBtn.textContent = "Hapus Foto";
  removePhotoBtn.addEventListener("click", () => {
    pendingImageData = "";
    pendingImageFlag = false;
    renderPhotoPreview();
    statusNote.textContent = "Lampiran foto dihapus dari draf.";
  });

  photoPreviewHead.append(photoPreviewLabel, removePhotoBtn);

  const photoPreviewImg = document.createElement("img");
  photoPreviewImg.alt = "Pratinjau lampiran foto";
  photoPreviewImg.style.cssText =
    "width:100%;max-height:180px;object-fit:contain;border-radius:8px;background:#fff5f8;display:block;";

  photoPreviewBox.append(photoPreviewHead, photoPreviewImg);

  function renderPhotoPreview() {
    if (pendingImageData) {
      photoPreviewImg.src = pendingImageData;
      photoPreviewBox.hidden = false;
    } else {
      photoPreviewImg.removeAttribute("src");
      photoPreviewBox.hidden = true;
    }
  }

  function snapshotDraft() {
    if (editor.hidden || editingId) return;
    const hasSomething =
      titleInput.value.trim() ||
      bodyArea.value.trim() ||
      ocrArea.value.trim() ||
      pendingMathBlocks.length > 0;
    if (!hasSomething) return;
    saveDraft({
      folder: folderSelect.value,
      title: titleInput.value,
      body: bodyArea.value,
      ocr: ocrArea.value,
      mathBlocks: pendingMathBlocks
    });
  }

  cameraBtn.addEventListener("click", () => {
    ocrSourceBox.hidden = true;
    snapshotDraft();
    photoOnlyInput.click();
  });

  ocrBtn.addEventListener("click", () => {
    ocrSourceBox.hidden = !ocrSourceBox.hidden;
    if (!ocrSourceBox.hidden) {
      statusNote.textContent = "Pilih sumber OCR: Kamera OCR atau Galeri OCR.";
    }
  });

  ocrFromCamBtn.addEventListener("click", () => {
    ocrSourceBox.hidden = true;
    snapshotDraft();
    ocrCameraInput.click();
  });

  ocrFromGalleryBtn.addEventListener("click", () => {
    ocrSourceBox.hidden = true;
    snapshotDraft();
    ocrGalleryInput.click();
  });

  // Foto langsung dilampirkan ke draf tanpa menutup editor
  photoOnlyInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|heic|heif)$/i.test(file.type) && !file.type.startsWith("image/")) {
      statusNote.textContent = "File harus berupa gambar.";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      statusNote.textContent = "Ukuran foto maksimal 10 MB.";
      return;
    }

    statusNote.textContent = "Menyiapkan lampiran foto...";
    try {
      pendingImageData = await compressImageToDataUrl(file);
      pendingImageFlag = true;
      renderPhotoPreview();
    } catch {
      statusNote.textContent = "Gagal memproses foto.";
      return;
    }

    if (!titleInput.value.trim()) {
      const nowStr = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      titleInput.value = `Potret Catatan (${nowStr})`;
    }
    snapshotDraft();
    statusNote.textContent = "Foto terlampir! Lengkapi catatan lalu tekan Simpan ke Binder.";
  });

  async function handleOcrFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type) || file.size > 8 * 1024 * 1024) {
      statusNote.textContent = "Pilih gambar PNG/JPG/WEBP maks 8 MB untuk OCR.";
      return;
    }
    pendingImageFlag = true;
    try {
      pendingImageData = await compressImageToDataUrl(file);
      renderPhotoPreview();
    } catch {
      pendingImageData = "";
      renderPhotoPreview();
    }
    statusNote.textContent = "Memindai teks OCR...";
    const res = await runSafeOCR(file, "ind+eng");
    if (res && res.text) {
      ocrArea.value = res.text;
    }
    snapshotDraft();
    statusNote.textContent = res?.message || "Proses OCR selesai.";
  }

  ocrCameraInput.addEventListener("change", handleOcrFile);
  ocrGalleryInput.addEventListener("change", handleOcrFile);

  const bodyArea = el("textarea", "dzili-textarea");
  bodyArea.rows = 5;
  bodyArea.placeholder = "Tulis catatan, teorema, atau rumus...";

  const ocrArea = el("textarea", "dzili-textarea");
  ocrArea.rows = 2;
  ocrArea.placeholder = "Hasil scan OCR (bisa diedit atau dilengkapi manual)...";

  titleInput.addEventListener("input", snapshotDraft);
  bodyArea.addEventListener("input", snapshotDraft);
  ocrArea.addEventListener("input", snapshotDraft);

  const snippetBar = el("div", "dzili-bdr-snippets");

  function insertSnippet(snippet) {
    const start = bodyArea.selectionStart ?? bodyArea.value.length;
    const end = bodyArea.selectionEnd ?? bodyArea.value.length;
    bodyArea.value = bodyArea.value.slice(0, start) + snippet + bodyArea.value.slice(end);
    bodyArea.focus();
    snapshotDraft();
  }

  [
    ["+ Teorema", "\n[Teorema] "],
    ["+ Rumus", "\n[Rumus] "],
    ["+ Definisi", "\n[Definisi] "],
    ...SYMBOLS.map((s) => [s, s])
  ].forEach(([label, snip]) => {
    const b = el("button", "dzili-sym-btn", label);
    b.type = "button";
    b.addEventListener("click", () => insertSnippet(snip));
    snippetBar.appendChild(b);
  });

  const mathToolbarSlot = document.createElement("div");
  const mathListSlot = document.createElement("div");

  async function ensureMathPanel() {
    const bridge = await loadMathBridge();
    if (!mathPanelInstance) {
      mathPanelInstance = bridge.createMathToolsPanel({
        getFolder: () => folderSelect.value,
        getBlocks: () => pendingMathBlocks,
        setBlocks: (next) => {
          pendingMathBlocks = next;
          snapshotDraft();
        }
      });
      mathToolbarSlot.appendChild(mathPanelInstance.toolbar);
      mathListSlot.appendChild(mathPanelInstance.listEl);
    }
    pendingMathBlocks = bridge.sanitizeBlocksArray(pendingMathBlocks);
    mathPanelInstance.sync();
  }

  folderSelect.addEventListener("change", () => {
    if (mathPanelInstance) mathPanelInstance.sync();
    snapshotDraft();
  });

  const saveBtn = el("button", "dzili-btn-primary", "Simpan ke Binder");
  saveBtn.type = "submit";
  const cancelBtn = el("button", "dzili-btn-ghost", "Batal");
  cancelBtn.type = "button";

  editor.append(
    folderSelect,
    titleInput,
    toolRow,
    ocrSourceBox,
    photoPreviewBox,
    snippetBar,
    mathToolbarSlot,
    bodyArea,
    mathListSlot,
    ocrArea,
    saveBtn,
    cancelBtn
  );

  const listEl = el("div", "dzili-bdr-list");

  function openEditor(item = null) {
    editingId = item ? item.id : null;
    pendingImageFlag = Boolean(item?.imageData);
    pendingImageData = item?.imageData || "";
    pendingMathBlocks = Array.isArray(item?.mathBlocks) ? [...item.mathBlocks] : [];
    folderSelect.value = item?.folder || (activeFolder !== "Semua" ? activeFolder : "Kalkulus");
    titleInput.value = item?.title || "";
    bodyArea.value = item?.body || "";
    ocrArea.value = item?.ocr || "";
    statusNote.textContent = "";
    ocrSourceBox.hidden = true;

    if (!item) {
      const draft = loadDraft();
      if (draft) {
        folderSelect.value = normFolder(draft.folder || folderSelect.value);
        titleInput.value = draft.title || "";
        bodyArea.value = draft.body || "";
        ocrArea.value = draft.ocr || "";
        pendingMathBlocks = Array.isArray(draft.mathBlocks) ? [...draft.mathBlocks] : [];
        statusNote.textContent = "Draf catatan sebelumnya dipulihkan.";
      }
    }

    renderPhotoPreview();
    editor.hidden = false;
    titleInput.focus();
    ensureMathPanel();
  }

  newBtn.addEventListener("click", () => openEditor(null));
  cancelBtn.addEventListener("click", () => {
    editingId = null;
    pendingImageFlag = false;
    pendingImageData = "";
    pendingMathBlocks = [];
    renderPhotoPreview();
    clearDraft();
    editor.hidden = true;
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    render();
  });

  editor.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = cleanText(titleInput.value, 150) || (pendingImageData ? "Potret Catatan" : "Catatan");
    const body = cleanText(bodyArea.value, 15000);
    const ocr = cleanText(ocrArea.value, 10000);
    const folder = normFolder(folderSelect.value);
    const updatedAt = new Date().toISOString().slice(0, 10);
    const existing = editingId ? notes.find((n) => n.id === editingId) : null;

    let cleanBlocks = pendingMathBlocks;
    if (cleanBlocks.length > 0) {
      const bridge = await loadMathBridge();
      cleanBlocks = bridge.sanitizeBlocksArray(cleanBlocks);
    }

    const record = {
      id: editingId || `bdr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      folder,
      title,
      body,
      ocr,
      mathBlocks: cleanBlocks,
      favorite: existing ? Boolean(existing.favorite) : false,
      hasImage: Boolean(pendingImageData),
      imageData: pendingImageData,
      updatedAt
    };

    try {
      await putNote(record);
      notes = await loadNotes();
      editingId = null;
      pendingImageFlag = false;
      pendingImageData = "";
      pendingMathBlocks = [];
      renderPhotoPreview();
      clearDraft();
      editor.hidden = true;
      statusNote.textContent = "Tersimpan ke Binder.";
      render();
    } catch (err) {
      statusNote.textContent =
        err?.name === "QuotaExceededError"
          ? "Penyimpanan perangkat penuh. Kurangi ukuran/jumlah foto."
          : "Gagal menyimpan catatan ke penyimpanan lokal.";
    }
  });

  function renderFolders() {
    folderShelf.textContent = "";
    ["Semua", ...FOLDERS].forEach((f) => {
      const btn = el("button", "dzili-chip-btn", f);
      btn.type = "button";
      btn.classList.toggle("is-active", activeFolder === f);
      btn.addEventListener("click", () => {
        activeFolder = f;
        render();
      });
      folderShelf.appendChild(btn);
    });
  }

  function render() {
    renderFolders();
    const q = searchQuery.trim().toLowerCase();
    const filtered = notes.filter((n) => {
      if (activeFolder !== "Semua" && n.folder !== activeFolder) return false;
      if (onlyFav && !n.favorite) return false;
      if (!q) return true;
      return `${n.title} ${n.folder} ${n.body} ${n.ocr}`.toLowerCase().includes(q);
    });

    listEl.textContent = "";
    if (!filtered.length) {
      const empty = el("div", "dzili-empty-card");
      empty.append(
        el("strong", "", "Binder Masih Kosong"),
        el("p", "", "Tekan + Lembar Baru untuk menyimpan rumus, catatan kuliah, atau hasil OCR.")
      );
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((item) => {
      const card = el("div", "dzili-bdr-card");
      const head = el("div", "dzili-bdr-card-head");
      const badge = el("span", "dzili-bdr-folder", item.folder);
      const favBtn = el("button", "dzili-fav-btn", item.favorite ? "★" : "☆");
      favBtn.type = "button";
      favBtn.addEventListener("click", async () => {
        item.favorite = !item.favorite;
        await putNote(item);
        notes = await loadNotes();
        render();
      });
      head.append(badge, favBtn);

      const title = el("h4", "", item.title);
      const mathSummary = item.mathBlocks?.length
        ? item.mathBlocks.map((b) => BLOCK_BADGE_LABELS[b.type] || "Visual").join(" • ")
        : "";
      const previewSource =
        item.body ||
        item.ocr ||
        mathSummary ||
        (item.imageData || item.hasImage ? "Lampiran foto catatan" : "");
      const preview = el("pre", "dzili-bdr-preview", previewSource.slice(0, 240));
      preview.style.whiteSpace = "pre-wrap";
      preview.style.wordBreak = "break-word";

      let metaBadgeRow = null;
      const pills = [];
      if (item.mathBlocks?.length) {
        item.mathBlocks.forEach((b) => pills.push(BLOCK_BADGE_LABELS[b.type] || "Visual Matematika"));
      }
      if (item.body && item.ocr) {
        pills.push("Ada OCR");
      }
      if (pills.length) {
        metaBadgeRow = document.createElement("div");
        metaBadgeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;margin:6px 0;";
        pills.forEach((text) => {
          const pill = document.createElement("span");
          pill.textContent = text;
          pill.style.cssText =
            "font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:#fff5f8;border:1px solid #f5c7d6;color:#ec3a68;";
          metaBadgeRow.appendChild(pill);
        });
      }

      let photoThumb = null;
      if (item.imageData) {
        photoThumb = document.createElement("img");
        photoThumb.src = item.imageData;
        photoThumb.alt = item.title;
        photoThumb.className = "dzili-bdr-photo";
        photoThumb.style.width = "100%";
        photoThumb.style.maxHeight = "220px";
        photoThumb.style.objectFit = "cover";
        photoThumb.style.borderRadius = "12px";
        photoThumb.style.margin = "8px 0";
      }

      const actions = el("div", "dzili-tl-actions");
      const editBtn = el("button", "dzili-btn-mini", "Edit");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => openEditor(item));

      const jpgBtn = el("button", "dzili-btn-mini", "JPG");
      jpgBtn.type = "button";
      jpgBtn.addEventListener("click", () => downloadNoteImage(item));

      const dlBtn = el("button", "dzili-btn-mini", "Unduh");
      dlBtn.type = "button";
      dlBtn.addEventListener("click", () => downloadNoteImage(item));

      const pdfBtn = el("button", "dzili-btn-mini", "PDF");
      pdfBtn.type = "button";
      pdfBtn.addEventListener("click", () => exportNoteToPDF(item));

      const delBtn = el("button", "dzili-btn-mini", "Hapus");
      delBtn.type = "button";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm("Hapus lembar binder ini?")) return;
        await removeNote(item.id);
        notes = await loadNotes();
        render();
      });

      actions.append(editBtn, jpgBtn, dlBtn, pdfBtn, delBtn);
      card.append(head, title);
      if (metaBadgeRow) card.appendChild(metaBadgeRow);
      if (photoThumb) card.appendChild(photoThumb);
      card.append(preview, actions);
      listEl.appendChild(card);
    });
  }

  hostEl.append(topBar, folderShelf, editor, listEl);

  new MutationObserver(() => {
    requestAnimationFrame(() => {
      const a = folderShelf.querySelector(".is-active, .active, .is-selected");
      if (!a) return;
      folderShelf.scrollLeft = Math.max(0, a.offsetLeft - (folderShelf.clientWidth - a.offsetWidth) / 2);
    });
  }).observe(folderShelf, { childList: true });

  (() => {
    if (!document.getElementById("dzili-bdr-fullscreen-style")) {
      const st = document.createElement("style");
      st.id = "dzili-bdr-fullscreen-style";
      st.textContent = [
        "body.dzili-bdr-writing{overflow:hidden!important}",
        ".dzili-bdr-form:not([hidden]){position:fixed!important;top:0!important;left:0!important;right:0!important;bottom:0!important;width:auto!important;max-width:none!important;height:auto!important;margin:0!important;z-index:99999!important;display:flex!important;flex-direction:column!important;gap:8px!important;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 12px)!important;border:0!important;border-radius:0!important;background:#fff5f8!important;box-sizing:border-box!important;overflow-y:auto!important;overscroll-behavior:contain}",
        ".dzili-bdr-form:not([hidden])>*{flex-shrink:0!important;margin-top:0!important;margin-bottom:0!important}",
        ".dzili-bdr-form:not([hidden])>textarea:first-of-type{flex:0 0 auto!important;min-height:130px!important;height:auto!important;resize:vertical!important}",
        ".dzili-bdr-form:not([hidden])>textarea:last-of-type{flex:0 0 auto!important;min-height:56px!important;max-height:90px!important}",
        ".dzili-bdr-actions{display:flex;gap:8px}",
        ".dzili-bdr-actions>button{flex:1 1 0;margin:0!important;width:auto!important}",
        ".dzili-bdr-actions>button:first-child{flex:2 1 0}"
      ].join("\n");
      document.head.appendChild(st);
    }

    const direct = Array.from(editor.children).filter((c) => c.tagName === "BUTTON");
    if (direct.length === 2) {
      const bar = document.createElement("div");
      bar.className = "dzili-bdr-actions";
      editor.insertBefore(bar, direct[0]);
      bar.append(direct[0], direct[1]);
    }

    const holder = document.createComment("dzili-bdr-editor");
    editor.after(holder);
    const vv = window.visualViewport;

    const fit = () => {
      if (editor.hidden) return;
      const h = vv ? vv.height : window.innerHeight;
      const t = vv ? vv.offsetTop : 0;
      editor.style.setProperty("top", t + "px", "important");
      editor.style.setProperty("height", h + "px", "important");
      editor.style.setProperty("bottom", "auto", "important");
    };

    const sync = () => {
      if (editor.hidden) {
        document.body.classList.remove("dzili-bdr-writing");
        ["top", "height", "bottom"].forEach((k) => editor.style.removeProperty(k));
        if (holder.parentNode && editor.parentNode !== holder.parentNode) {
          holder.parentNode.insertBefore(editor, holder);
        }
        return;
      }
      const active = document.activeElement;
      if (editor.parentNode !== document.body) document.body.appendChild(editor);
      document.body.classList.add("dzili-bdr-writing");
      fit();
      if (active && active !== document.body && editor.contains(active)) active.focus();
    };

    new MutationObserver(sync).observe(editor, { attributes: true, attributeFilter: ["hidden"] });
    if (vv) {
      vv.addEventListener("resize", fit);
      vv.addEventListener("scroll", fit);
    }
    sync();
  })();

  loadNotes().then((loaded) => {
    notes = loaded;
    render();
  });

  return { refresh: async () => { notes = await loadNotes(); render(); } };
}
