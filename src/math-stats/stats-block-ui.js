import { compute1DStats, computeRegression, normalRangeProbability } from './stats-math.js';
import { StatsCanvasRenderer } from './canvas-stats-renderer.js';

function fmt(n) {
  return Number(n.toFixed(2)).toLocaleString('id-ID');
}

function parse1DText(text) {
  return text
    .split(/[\s,;]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
}

function parse2DText(text) {
  return text
    .split(/[;\n]+/)
    .map((pairStr) => {
      const parts = pairStr.split(',').map((s) => Number(s.trim()));
      return parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])
        ? parts
        : null;
    })
    .filter(Boolean);
}

export class StatsBlockUI {
  constructor(container, block, session) {
    this.container = container;
    this.block = block;
    this.session = session;

    this.buildDOM();
    this.syncControls();
    this.render();
  }

  buildDOM() {
    this.container.innerHTML = '';
    this.container.style.cssText =
      'border:1px solid #CBD5E1;border-radius:12px;background:#F8FAFC;padding:10px;margin:10px 0;font-family:system-ui,-apple-system,sans-serif;';

    this.modeRow = document.createElement('div');
    this.modeRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';

    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText =
      'width:100%;height:230px;display:block;border-radius:8px;border:1px solid #E2E8F0;';
    this.renderer = new StatsCanvasRenderer(this.canvas);

    this.inputBox = document.createElement('div');
    this.inputBox.style.cssText = 'margin-top:8px;';

    this.summaryBox = document.createElement('div');
    this.summaryBox.style.cssText =
      'display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;padding:8px 10px;background:#F0FDFA;border:1px solid #99F6E4;border-radius:8px;font-size:13px;color:#115E59;';

    this.container.append(this.modeRow, this.canvas, this.inputBox, this.summaryBox);
  }

  syncControls() {
    this.renderModeButtons();
    this.renderInputControls();
  }

  renderModeButtons() {
    this.modeRow.innerHTML = '';
    const modes = [
      { key: 'histogram', label: 'Histogram' },
      { key: 'boxplot', label: 'Box Plot' },
      { key: 'scatter', label: 'Diagram Pencar' },
      { key: 'normal', label: 'Kurva Normal' }
    ];

    for (const m of modes) {
      const active = this.block.data.mode === m.key;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = m.label;
      btn.style.cssText = `padding:5px 10px;border-radius:999px;font-size:12px;cursor:pointer;border:1px solid ${
        active ? '#0D9488' : '#CBD5E1'
      };background:${active ? '#CCFBF1' : '#FFFFFF'};color:${
        active ? '#0F766E' : '#334155'
      };font-weight:${active ? '600' : '400'};`;

      btn.addEventListener('click', () => {
        const patchData = { mode: m.key };
        if (m.key === 'scatter') {
          const hasPairs = (this.block.data.points || []).some((p) => Array.isArray(p));
          if (!hasPairs) {
            patchData.points = [[1, 2.5], [2, 3.8], [3, 5.1], [4, 7.0], [5, 8.4]];
            patchData.regression = true;
          }
        } else if (m.key === 'normal' && !this.block.data.normal) {
          patchData.normal = { mean: 0, sd: 1, from: -1, to: 1 };
        }

        const updated = this.session.updateBlock(
          this.block.id,
          { data: patchData },
          true
        );
        if (updated) {
          this.block = updated;
          this.syncControls();
          this.render();
        }
      });

      this.modeRow.appendChild(btn);
    }
  }

  renderInputControls() {
    this.inputBox.innerHTML = '';
    const mode = this.block.data.mode;

    if (mode === 'normal') {
      const initialNorm = this.block.data.normal || { mean: 0, sd: 1, from: -1, to: 1 };
      const grid = document.createElement('div');
      grid.style.cssText =
        'display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:6px;';

      const fields = [
        { key: 'mean', label: 'Mean (μ)', step: '0.5' },
        { key: 'sd', label: 'Simp. Baku (σ)', step: '0.1' },
        { key: 'from', label: 'Batas Kiri', step: '0.5' },
        { key: 'to', label: 'Batas Kanan', step: '0.5' }
      ];

      for (const f of fields) {
        const wrap = document.createElement('label');
        wrap.style.cssText =
          'display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;background:#FFF;padding:5px 8px;border-radius:8px;border:1px solid #E2E8F0;';
        const span = document.createElement('span');
        span.textContent = f.label;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.step = f.step;
        inp.value = String(initialNorm[f.key] ?? 0);
        inp.style.cssText = 'border:none;outline:none;font-size:14px;font-weight:700;width:100%;';

        const applyNormPatch = (recordHistory) => {
          const val = Number(inp.value);
          if (!Number.isFinite(val)) return;
          if (f.key === 'sd' && val <= 0) return;

          const latestNorm = this.block.data.normal || { mean: 0, sd: 1, from: -1, to: 1 };
          const nextNorm = { ...latestNorm, [f.key]: val };
          const updated = this.session.updateBlock(
            this.block.id,
            { data: { normal: nextNorm } },
            recordHistory
          );
          if (updated) {
            this.block = updated;
            this.render();
          }
        };

        inp.addEventListener('input', () => applyNormPatch(false));
        inp.addEventListener('change', () => applyNormPatch(true));

        wrap.append(span, inp);
        grid.appendChild(wrap);
      }

      this.inputBox.appendChild(grid);
      return;
    }

    const input = document.createElement('input');
    input.type = 'text';
    input.style.cssText =
      'width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #94A3B8;border-radius:8px;font-size:13px;background:#FFF;';

    if (mode === 'scatter') {
      input.placeholder = 'Pasangan x,y dipisah titik koma. Contoh: 1,2.5; 2,3.8; 3,5.1';
      const pairs = (this.block.data.points || []).filter((p) => Array.isArray(p));
      input.value = pairs.map((p) => `${p[0]},${p[1]}`).join('; ');

      const applyScatter = (recordHistory) => {
        const parsed = parse2DText(input.value);
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { points: parsed } },
          recordHistory
        );
        if (updated) {
          this.block = updated;
          this.render();
        }
      };

      input.addEventListener('input', () => applyScatter(false));
      input.addEventListener('change', () => applyScatter(true));

      const regToggle = document.createElement('label');
      regToggle.style.cssText =
        'display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;color:#334155;cursor:pointer;';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = Boolean(this.block.data.regression);
      cb.addEventListener('change', () => {
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { regression: cb.checked } },
          true
        );
        if (updated) {
          this.block = updated;
          this.render();
        }
      });
      regToggle.append(cb, document.createTextNode('Tampilkan garis regresi linear'));
      this.inputBox.append(input, regToggle);
    } else {
      input.placeholder = 'Masukkan data dipisah koma. Contoh: 12, 15, 14, 18, 20, 15, 22';
      const nums = (this.block.data.points || []).map((p) => (Array.isArray(p) ? p[0] : p));
      input.value = nums.join(', ');

      const apply1D = (recordHistory) => {
        const parsed = parse1DText(input.value);
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { points: parsed } },
          recordHistory
        );
        if (updated) {
          this.block = updated;
          this.render();
        }
      };

      input.addEventListener('input', () => apply1D(false));
      input.addEventListener('change', () => apply1D(true));

      this.inputBox.appendChild(input);
    }
  }

  render() {
    this.renderer.render(this.block.data, this.block.view);
    const mode = this.block.data.mode;

    if (mode === 'normal') {
      const n = this.block.data.normal || { mean: 0, sd: 1, from: -1, to: 1 };
      const prob = normalRangeProbability(n.from, n.to, n.mean, n.sd);
      this.summaryBox.innerHTML =
        `<span><strong>Mean (μ):</strong> ${fmt(n.mean)}</span>` +
        `<span><strong>Simp. Baku (σ):</strong> ${fmt(n.sd)}</span>` +
        `<span><strong>Luas Area:</strong> ${fmt(prob)} (${fmt(prob * 100)}%)</span>`;
      return;
    }

    if (mode === 'scatter') {
      const pairs = (this.block.data.points || []).filter((p) => Array.isArray(p));
      const reg = computeRegression(pairs);
      if (!reg) {
        this.summaryBox.textContent = 'Menunggu minimal 2 pasangan titik (x, y).';
        return;
      }
      this.summaryBox.innerHTML =
        `<span><strong>n:</strong> ${reg.n}</span>` +
        `<span><strong>Korelasi (r):</strong> ${fmt(reg.r)}</span>` +
        `<span><strong>R²:</strong> ${fmt(reg.r2)}</span>`;
      return;
    }

    const nums = (this.block.data.points || []).map((p) => (Array.isArray(p) ? p[0] : p));
    const st = compute1DStats(nums);
    if (!st) {
      this.summaryBox.textContent = 'Belum ada data angka.';
      return;
    }

    const modusStr = st.modes.length > 0 ? st.modes.map(fmt).join(', ') : 'Tidak ada';
    this.summaryBox.innerHTML =
      `<span><strong>Mean:</strong> ${fmt(st.mean)}</span>` +
      `<span><strong>Median:</strong> ${fmt(st.median)}</span>` +
      `<span><strong>Modus:</strong> ${modusStr}</span>` +
      `<span><strong>Simp. Baku (s):</strong> ${fmt(st.stdDev)}</span>`;
  }
}
