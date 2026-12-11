import { sanitizeMathBlock } from './storage/sanitizer.js';
import { GraphBlockUI } from './math-graph/index.js';
import { Shape3DBlockUI, SHAPE_META } from './math-3d/index.js';
import { StatsBlockUI } from './math-stats/index.js';
import { SketchBlockUI } from './math-sketch/index.js';
import { rasterizeMathBlock } from './export/block-rasterizer.js';

const MATH_TOOLS = {
  math_graph: {
    key: 'math_graph',
    label: '+ Grafik Fungsi',
    badge: 'Grafik Fungsi',
    create: () => ({
      type: 'math_graph',
      data: {
        fns: [{ id: 'f1', expr: 'x^2 - 3*x + 2', color: '#2563EB', on: true }],
        sliders: [],
        overlays: { roots: true, extrema: true, tangent: null, integral: null }
      }
    })
  },
  math_3d: {
    key: 'math_3d',
    label: '+ Bangun 3D',
    badge: 'Bangun 3D',
    create: () => ({
      type: 'math_3d',
      data: {
        shape: 'cuboid',
        dims: { p: 8, l: 4, t: 5 }
      }
    })
  },
  math_stats: {
    key: 'math_stats',
    label: '+ Grafik Statistika',
    badge: 'Statistika',
    create: () => ({
      type: 'math_stats',
      data: {
        mode: 'histogram',
        points: [12, 15, 14, 18, 20, 15, 22, 19, 17, 15],
        regression: true,
        normal: { mean: 0, sd: 1, from: -1, to: 1 }
      }
    })
  },
  math_sketch: {
    key: 'math_sketch',
    label: '+ Papan Sketsa',
    badge: 'Papan Sketsa',
    create: () => ({
      type: 'math_sketch',
      data: { strokes: [] },
      view: { ratio: '16:9', bg: 'grid' }
    })
  }
};

const FOLDER_TOOL_ORDER = {
  Kalkulus: ['math_graph', 'math_sketch', 'math_3d', 'math_stats'],
  Aljabar: ['math_graph', 'math_sketch', 'math_3d', 'math_stats'],
  Geometri: ['math_3d', 'math_sketch', 'math_graph', 'math_stats'],
  Statistika: ['math_stats', 'math_sketch', 'math_graph', 'math_3d'],
  Analisis: ['math_graph', 'math_sketch', 'math_stats', 'math_3d'],
  Umum: ['math_sketch', 'math_graph', 'math_3d', 'math_stats']
};

export function sanitizeBlocksArray(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((b) => b && b.type !== 'text')
    .map((b) => sanitizeMathBlock(b))
    .filter(Boolean);
}

export function describeMathBlock(block) {
  if (!block) return '';
  if (block.type === 'math_3d') {
    const label = SHAPE_META[block.data?.shape]?.label || 'Bangun 3D';
    return `3D: ${label}`;
  }
  return MATH_TOOLS[block.type]?.badge || 'Visual Matematika';
}

export function createMathToolsPanel({ getFolder, getBlocks, setBlocks }) {
  let showAll = false;

  const toolbar = document.createElement('div');
  toolbar.className = 'dzili-bdr-tools';
  toolbar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;';

  const listEl = document.createElement('div');
  listEl.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

  // Adapter sesi ringan agar keempat BlockUI bisa menyimpan perubahan ke state modal Binder
  const sessionAdapter = {
    updateBlock(blockId, patch) {
      const currentList = getBlocks();
      const idx = currentList.findIndex((b) => b.id === blockId);
      if (idx === -1) return null;

      const cur = currentList[idx];
      const merged = {
        ...cur,
        data: patch.data ? { ...cur.data, ...patch.data } : cur.data,
        view: patch.view ? { ...cur.view, ...patch.view } : cur.view
      };
      const clean = sanitizeMathBlock(merged);
      if (!clean) return null;

      const nextList = [...currentList];
      nextList[idx] = clean;
      setBlocks(nextList);
      return clean;
    }
  };

  function renderToolbar() {
    toolbar.innerHTML = '';
    const folder = getFolder() || 'Kalkulus';
    const order = FOLDER_TOOL_ORDER[folder] || FOLDER_TOOL_ORDER.Umum;
    const primaryKeys = order.slice(0, 2);
    const secondaryKeys = order.slice(2);

    const makeToolBtn = (key, isPrimary) => {
      const tool = MATH_TOOLS[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isPrimary ? 'dzili-chip-btn is-active' : 'dzili-chip-btn';
      btn.textContent = tool.label;
      btn.addEventListener('click', () => {
        const clean = sanitizeMathBlock(tool.create());
        if (!clean) return;
        setBlocks([...getBlocks(), clean]);
        renderBlocks();
        listEl.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      return btn;
    };

    primaryKeys.forEach((k) => toolbar.appendChild(makeToolBtn(k, true)));

    if (showAll) {
      secondaryKeys.forEach((k) => toolbar.appendChild(makeToolBtn(k, false)));
    }

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'dzili-btn-ghost';
    moreBtn.style.cssText = 'padding:5px 10px;font-size:12px;';
    moreBtn.textContent = showAll ? 'Tutup Alat' : 'Alat Lainnya...';
    moreBtn.addEventListener('click', () => {
      showAll = !showAll;
      renderToolbar();
    });
    toolbar.appendChild(moreBtn);
  }

  function renderBlocks() {
    listEl.innerHTML = '';
    const blocks = getBlocks();

    blocks.forEach((blk, idx) => {
      const card = document.createElement('div');
      card.style.cssText =
        'background:#ffffff;border:1px solid #f5c7d6;border-radius:12px;padding:8px;';

      const head = document.createElement('div');
      head.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;';

      const tag = document.createElement('span');
      tag.textContent = `${idx + 1}. ${describeMathBlock(blk)}`;
      tag.style.cssText = 'font-size:12px;font-weight:700;color:#ec3a68;';

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'dzili-btn-mini';
      removeBtn.textContent = 'Hapus Visual';
      removeBtn.addEventListener('click', () => {
        setBlocks(getBlocks().filter((item) => item.id !== blk.id));
        renderBlocks();
      });

      head.append(tag, removeBtn);

      const mount = document.createElement('div');
      card.append(head, mount);
      listEl.appendChild(card);

      if (blk.type === 'math_graph') {
        new GraphBlockUI(mount, blk, sessionAdapter);
      } else if (blk.type === 'math_3d') {
        new Shape3DBlockUI(mount, blk, sessionAdapter);
      } else if (blk.type === 'math_stats') {
        new StatsBlockUI(mount, blk, sessionAdapter);
      } else if (blk.type === 'math_sketch') {
        new SketchBlockUI(mount, blk, sessionAdapter);
      }
    });
  }

  function sync() {
    renderToolbar();
    renderBlocks();
  }

  return { toolbar, listEl, sync };
}

export function renderNoteToJpegDataUrl(note) {
  const width = 800;
  const padX = 44;
  const contentW = width - padX * 2;
  const dpr = 2;

  const measure = document.createElement('canvas').getContext('2d');
  const wrapLines = (text, font, maxW) => {
    measure.font = font;
    const out = [];
    for (const para of String(text || '').split('\n')) {
      if (!para.trim()) {
        out.push('');
        continue;
      }
      let line = '';
      for (const w of para.split(/\s+/)) {
        const test = line ? `${line} ${w}` : w;
        if (measure.measureText(test).width <= maxW) line = test;
        else {
          if (line) out.push(line);
          line = w;
        }
      }
      if (line) out.push(line);
    }
    return out;
  };

  let y = 46;
  const titleLines = wrapLines(note.title || 'Catatan Binder', '700 24px system-ui, sans-serif', contentW);
  y += 26 + titleLines.length * 32 + 16;

  const bodyLines = note.body ? wrapLines(note.body, '15px system-ui, sans-serif', contentW) : [];
  if (bodyLines.length) y += bodyLines.length * 23 + 16;

  const visuals = [];
  for (const blk of sanitizeBlocksArray(note.mathBlocks)) {
    const c = rasterizeMathBlock(blk, contentW, 380);
    if (c) {
      const h = Math.round((c.height / c.width) * contentW);
      visuals.push({ canvas: c, h, label: describeMathBlock(blk) });
      y += h + 30;
    }
  }

  const ocrLines = note.ocr ? wrapLines(note.ocr, '14px system-ui, sans-serif', contentW) : [];
  if (ocrLines.length) y += 26 + ocrLines.length * 21 + 16;

  const totalH = Math.max(280, y + 28);
  const out = document.createElement('canvas');
  out.width = width * dpr;
  out.height = totalH * dpr;
  const ctx = out.getContext('2d');
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, totalH);

  let curY = 46;
  ctx.fillStyle = '#ec3a68';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`Folder: ${note.folder || 'Umum'} • ${note.updatedAt || ''}`, padX, curY);
  curY += 26;

  ctx.fillStyle = '#2b1420';
  ctx.font = '700 24px system-ui, sans-serif';
  titleLines.forEach((ln) => {
    ctx.fillText(ln, padX, curY);
    curY += 32;
  });
  curY += 10;

  if (bodyLines.length) {
    ctx.fillStyle = '#1e293b';
    ctx.font = '15px system-ui, sans-serif';
    bodyLines.forEach((ln) => {
      ctx.fillText(ln, padX, curY);
      curY += 23;
    });
    curY += 12;
  }

  for (const v of visuals) {
    ctx.drawImage(v.canvas, padX, curY, contentW, v.h);
    ctx.strokeStyle = '#f5c7d6';
    ctx.strokeRect(padX, curY, contentW, v.h);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(v.label, padX, curY + v.h + 14);
    curY += v.h + 30;
  }

  if (ocrLines.length) {
    ctx.fillStyle = '#ec3a68';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('Hasil Scan OCR:', padX, curY);
    curY += 20;
    ctx.fillStyle = '#334155';
    ctx.font = '14px system-ui, sans-serif';
    ocrLines.forEach((ln) => {
      ctx.fillText(ln, padX, curY);
      curY += 21;
    });
  }

  return out.toDataURL('image/jpeg', 0.9);
}

export function appendMathBlocksToPrintDoc(doc, rawBlocks) {
  const blocks = sanitizeBlocksArray(rawBlocks);
  for (const blk of blocks) {
    const canvas = rasterizeMathBlock(blk, 680, 380);
    if (!canvas) continue;

    const wrap = doc.createElement('div');
    wrap.className = 'ocr-box';
    wrap.style.breakInside = 'avoid';

    const label = doc.createElement('div');
    label.className = 'meta';
    label.textContent = describeMathBlock(blk);

    const img = doc.createElement('img');
    img.src = canvas.toDataURL('image/png');
    img.alt = label.textContent;
    img.style.cssText =
      'width:100%;max-height:360px;object-fit:contain;border:1px solid #f5c7d6;border-radius:10px;margin-top:6px;display:block;background:#fff;';

    wrap.append(label, img);
    doc.body.appendChild(wrap);
  }
}
