import { simplifyFlatPoints, hitTestStroke } from './stroke-simplifier.js';
import { SketchCanvasRenderer } from './canvas-sketch-renderer.js';

const PEN_COLORS = [
  { hex: '#1E293B', label: 'Hitam' },
  { hex: '#2563EB', label: 'Biru' },
  { hex: '#DC2626', label: 'Merah' },
  { hex: '#059669', label: 'Hijau' },
  { hex: '#D97706', label: 'Oranye' }
];

const PEN_SIZES = [
  { w: 2, label: 'Tipis' },
  { w: 4, label: 'Sedang' },
  { w: 7, label: 'Tebal' }
];

export class SketchBlockUI {
  constructor(container, block, session) {
    this.container = container;
    this.block = block;
    this.session = session;

    this.tool = 'pen';
    this.color = '#1E293B';
    this.strokeWidth = 3;
    this.isDrawing = false;
    this.liveStroke = null;
    this.erasedDirty = false;

    this.buildDOM();
    this.render();
  }

  buildDOM() {
    this.container.innerHTML = '';
    this.container.style.cssText =
      'border:1px solid #CBD5E1;border-radius:12px;background:#F8FAFC;padding:10px;margin:10px 0;font-family:system-ui,-apple-system,sans-serif;';

    // 1. Baris kontrol alat, warna, ketebalan, latar, dan hapus
    this.controlsBar = document.createElement('div');
    this.controlsBar.style.cssText =
      'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';

    // 2. Kanvas sketsa 16:9
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText =
      'width:100%;display:block;border-radius:8px;border:1px solid #CBD5E1;touch-action:none;cursor:crosshair;';
    this.renderer = new SketchCanvasRenderer(this.canvas);

    this.container.append(this.controlsBar, this.canvas);
    this.renderControls();
    this.bindCanvasEvents();
  }

  renderControls() {
    this.controlsBar.innerHTML = '';

    // Grup Pena & Penghapus
    const modeGroup = document.createElement('div');
    modeGroup.style.cssText = 'display:flex;gap:4px;';

    for (const m of [
      { key: 'pen', label: 'Pena' },
      { key: 'eraser', label: 'Penghapus' }
    ]) {
      const active = this.tool === m.key;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = m.label;
      btn.style.cssText = `padding:5px 10px;border-radius:8px;font-size:12px;cursor:pointer;border:1px solid ${
        active ? '#2563EB' : '#CBD5E1'
      };background:${active ? '#DBEAFE' : '#FFFFFF'};color:${
        active ? '#1D4ED8' : '#334155'
      };font-weight:${active ? '600' : '400'};`;

      btn.addEventListener('click', () => {
        this.tool = m.key;
        this.canvas.style.cursor = m.key === 'eraser' ? 'cell' : 'crosshair';
        this.renderControls();
      });
      modeGroup.appendChild(btn);
    }

    // Grup Palet Warna
    const colorGroup = document.createElement('div');
    colorGroup.style.cssText = 'display:flex;align-items:center;gap:5px;';
    for (const c of PEN_COLORS) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.title = c.label;
      const selected = this.tool === 'pen' && this.color === c.hex;
      swatch.style.cssText = `width:20px;height:20px;border-radius:999px;background:${c.hex};cursor:pointer;border:${
        selected ? '2.5px solid #93C5FD' : '1.5px solid #FFFFFF'
      };box-shadow:0 0 0 1px #94A3B8;padding:0;`;

      swatch.addEventListener('click', () => {
        this.tool = 'pen';
        this.color = c.hex;
        this.canvas.style.cursor = 'crosshair';
        this.renderControls();
      });
      colorGroup.appendChild(swatch);
    }

    // Grup Ketebalan & Latar
    const rightGroup = document.createElement('div');
    rightGroup.style.cssText = 'display:flex;align-items:center;gap:4px;';

    for (const sz of PEN_SIZES) {
      const active = this.strokeWidth === sz.w;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = sz.label;
      btn.style.cssText = `padding:4px 7px;border-radius:6px;font-size:11px;cursor:pointer;border:1px solid ${
        active ? '#475569' : '#CBD5E1'
      };background:${active ? '#E2E8F0' : '#FFFFFF'};color:#1E293B;`;
      btn.addEventListener('click', () => {
        this.strokeWidth = sz.w;
        this.renderControls();
      });
      rightGroup.appendChild(btn);
    }

    const bgBtn = document.createElement('button');
    bgBtn.type = 'button';
    const currentBg = this.block.view.bg || 'grid';
    bgBtn.textContent = currentBg === 'grid' ? 'Kisi' : currentBg === 'lined' ? 'Garis' : 'Polos';
    bgBtn.style.cssText =
      'padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;border:1px solid #CBD5E1;background:#FFF;color:#334155;';
    bgBtn.addEventListener('click', () => {
      const nextBg = currentBg === 'grid' ? 'lined' : currentBg === 'lined' ? 'blank' : 'grid';
      const updated = this.session.updateBlock(
        this.block.id,
        { view: { bg: nextBg } },
        true
      );
      if (updated) {
        this.block = updated;
        this.renderControls();
        this.render();
      }
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Bersihkan';
    clearBtn.style.cssText =
      'padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;border:1px solid #FECACA;background:#FEF2F2;color:#DC2626;';
    clearBtn.addEventListener('click', () => {
      if (!this.block.data.strokes?.length) return;
      const updated = this.session.updateBlock(
        this.block.id,
        { data: { strokes: [] } },
        true
      );
      if (updated) {
        this.block = updated;
        this.render();
      }
    });

    rightGroup.append(bgBtn, clearBtn);
    this.controlsBar.append(modeGroup, colorGroup, rightGroup);
  }

  bindCanvasEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.isDrawing = true;
      const [lx, ly] = this.renderer.clientToLogical(e.clientX, e.clientY);

      if (this.tool === 'eraser') {
        this.erasedDirty = false;
        this.eraseAt(lx, ly);
      } else {
        this.liveStroke = {
          c: this.color,
          w: this.strokeWidth,
          pts: [lx, ly]
        };
        this.render();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDrawing) return;
      const [lx, ly] = this.renderer.clientToLogical(e.clientX, e.clientY);

      if (this.tool === 'eraser') {
        this.eraseAt(lx, ly);
      } else if (this.liveStroke) {
        const pts = this.liveStroke.pts;
        const lastX = pts[pts.length - 2];
        const lastY = pts[pts.length - 1];
        if (Math.hypot(lx - lastX, ly - lastY) >= 2) {
          pts.push(lx, ly);
          this.render();
        }
      }
    });

    const finishPointer = (e) => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      if (this.canvas.hasPointerCapture?.(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);

      if (this.tool === 'eraser') {
        if (this.erasedDirty) {
          const updated = this.session.updateBlock(
            this.block.id,
            { data: { strokes: [...(this.block.data.strokes || [])] } },
            true
          );
          if (updated) this.block = updated;
        }
        return;
      }

      if (this.liveStroke) {
        const compressedPts = simplifyFlatPoints(this.liveStroke.pts, 1.5);
        const finalStroke = {
          c: this.liveStroke.c,
          w: this.liveStroke.w,
          pts: compressedPts
        };
        this.liveStroke = null;

        if (finalStroke.pts.length >= 2) {
          const nextStrokes = [...(this.block.data.strokes || []), finalStroke];
          const updated = this.session.updateBlock(
            this.block.id,
            { data: { strokes: nextStrokes } },
            true
          );
          if (updated) this.block = updated;
        }
        this.render();
      }
    };

    this.canvas.addEventListener('pointerup', finishPointer);
    this.canvas.addEventListener('pointercancel', finishPointer);
  }

  eraseAt(lx, ly) {
    const strokes = this.block.data.strokes || [];
    const remaining = strokes.filter((st) => !hitTestStroke(st.pts, lx, ly, 16));
    if (remaining.length !== strokes.length) {
      this.erasedDirty = true;
      this.block = {
        ...this.block,
        data: { ...this.block.data, strokes: remaining }
      };
      this.render();
    }
  }

  render() {
    this.renderer.render(this.block.data, this.block.view, this.liveStroke);
  }
}
