import { compileExpression, extractParameters } from './parser.js';
import { GraphCanvasRenderer } from './canvas-renderer.js';

export class GraphBlockUI {
  constructor(container, block, session) {
    this.container = container;
    this.block = block;
    this.session = session;
    this.compiledFns = [];
    this.parseError = '';

    this.activePointers = new Map();
    this.lastPinchDist = null;

    this.buildDOM();
    this.recompileAll();
    this.render();
  }

  buildDOM() {
    this.container.innerHTML = '';
    this.container.style.cssText =
      'border:1px solid #CBD5E1;border-radius:12px;background:#F8FAFC;padding:10px;margin:10px 0;font-family:system-ui,-apple-system,sans-serif;';

    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px;';

    const badge = document.createElement('span');
    badge.textContent = 'f(x) =';
    badge.style.cssText = 'font-weight:700;color:#1D4ED8;font-size:14px;';

    this.exprInput = document.createElement('input');
    this.exprInput.type = 'text';
    this.exprInput.placeholder = 'Contoh: a*x^2 - 3*x + 2';
    this.exprInput.value = this.block.data.fns?.[0]?.expr || 'x^2 - 3*x + 2';
    this.exprInput.style.cssText =
      'flex:1;padding:6px 10px;border:1px solid #94A3B8;border-radius:8px;font-size:14px;background:#FFF;';

    this.resetBtn = document.createElement('button');
    this.resetBtn.type = 'button';
    this.resetBtn.textContent = 'Reset View';
    this.resetBtn.style.cssText =
      'padding:6px 10px;border:1px solid #CBD5E1;border-radius:8px;background:#FFF;font-size:12px;cursor:pointer;';

    headerRow.append(badge, this.exprInput, this.resetBtn);

    this.errorBox = document.createElement('div');
    this.errorBox.style.cssText = 'color:#DC2626;font-size:12px;margin-bottom:6px;display:none;';

    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText =
      'width:100%;height:240px;display:block;border-radius:8px;border:1px solid #E2E8F0;touch-action:none;cursor:grab;';
    this.renderer = new GraphCanvasRenderer(this.canvas);

    this.slidersBox = document.createElement('div');
    this.slidersBox.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-top:8px;';

    this.toolsRow = document.createElement('div');
    this.toolsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';

    this.container.append(
      headerRow,
      this.errorBox,
      this.canvas,
      this.slidersBox,
      this.toolsRow
    );

    this.bindEvents();
    this.renderSlidersUI();
    this.renderToolsUI();
  }

  bindEvents() {
    this.exprInput.addEventListener('input', () => {
      const expr = this.exprInput.value;
      const primaryFn = this.block.data.fns[0] || {
        id: 'f1',
        expr: 'x',
        color: '#2563EB',
        on: true
      };
      const updatedFns = [{ ...primaryFn, expr }, ...this.block.data.fns.slice(1)];

      const detectedSyms = extractParameters(expr);
      const existingSliders = this.block.data.sliders || [];
      const syncedSliders = detectedSyms.map((sym) => {
        const found = existingSliders.find((s) => s.sym === sym);
        return found || { sym, val: 1, min: -5, max: 5, step: 0.5 };
      });

      const updated = this.session.updateBlock(
        this.block.id,
        { data: { fns: updatedFns, sliders: syncedSliders } },
        true
      );
      if (updated) {
        this.block = updated;
        this.recompileAll();
        this.renderSlidersUI();
        this.render();
      }
    });

    this.resetBtn.addEventListener('click', () => {
      const updated = this.session.updateBlock(
        this.block.id,
        { view: { vp: [-6, 6, -4, 8] } },
        true
      );
      if (updated) {
        this.block = updated;
        this.render();
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.lastPinchDist = null;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      const prev = this.activePointers.get(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const [xMin, xMax, yMin, yMax] = this.block.view.vp;

      if (this.activePointers.size === 1) {
        const dxPx = e.clientX - prev.x;
        const dyPx = e.clientY - prev.y;
        const dxMath = (dxPx / this.renderer.width) * (xMax - xMin);
        const dyMath = (dyPx / this.renderer.height) * (yMax - yMin);

        this.applyViewportPatch(
          [xMin - dxMath, xMax - dxMath, yMin + dyMath, yMax + dyMath],
          false
        );
      } else if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);

        if (this.lastPinchDist && dist > 10) {
          const scale = this.lastPinchDist / dist;
          const rect = this.canvas.getBoundingClientRect();
          const midSx = (pts[0].x + pts[1].x) * 0.5 - rect.left;
          const midSy = (pts[0].y + pts[1].y) * 0.5 - rect.top;
          const [cx, cy] = this.renderer.screenToMath(midSx, midSy, this.block.view.vp);

          this.applyViewportPatch(
            [
              cx + (xMin - cx) * scale,
              cx + (xMax - cx) * scale,
              cy + (yMin - cy) * scale,
              cy + (yMax - cy) * scale
            ],
            false
          );
        }
        this.lastPinchDist = dist;
      }
    });

    const endPointer = (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.delete(e.pointerId);
      this.lastPinchDist = null;
      if (this.activePointers.size === 0) {
        this.applyViewportPatch([...this.block.view.vp], true);
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const scale = e.deltaY > 0 ? 1.12 : 0.88;
        const rect = this.canvas.getBoundingClientRect();
        const [cx, cy] = this.renderer.screenToMath(
          e.clientX - rect.left,
          e.clientY - rect.top,
          this.block.view.vp
        );
        const [xMin, xMax, yMin, yMax] = this.block.view.vp;

        this.applyViewportPatch(
          [
            cx + (xMin - cx) * scale,
            cx + (xMax - cx) * scale,
            cy + (yMin - cy) * scale,
            cy + (yMax - cy) * scale
          ],
          true
        );
      },
      { passive: false }
    );
  }

  applyViewportPatch(newVp, recordHistory) {
    const updated = this.session.updateBlock(
      this.block.id,
      { view: { vp: newVp } },
      recordHistory
    );
    if (updated) {
      this.block = updated;
      this.render();
    }
  }

  renderSlidersUI() {
    this.slidersBox.innerHTML = '';
    const sliders = this.block.data.sliders || [];

    for (const s of sliders) {
      const row = document.createElement('label');
      row.style.cssText =
        'display:flex;align-items:center;gap:8px;font-size:13px;color:#334155;background:#FFF;padding:4px 8px;border-radius:8px;border:1px solid #E2E8F0;';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${s.sym} = ${s.val}`;
      nameSpan.style.cssText = 'min-width:58px;font-weight:600;';

      const range = document.createElement('input');
      range.type = 'range';
      range.min = String(s.min);
      range.max = String(s.max);
      range.step = String(s.step);
      range.value = String(s.val);
      range.style.flex = '1';

      const updateVal = (recordHistory) => {
        const val = Number(range.value);
        nameSpan.textContent = `${s.sym} = ${val}`;
        const nextSliders = this.block.data.sliders.map((item) =>
          item.sym === s.sym ? { ...item, val } : item
        );
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { sliders: nextSliders } },
          recordHistory
        );
        if (updated) {
          this.block = updated;
          this.render();
        }
      };

      range.addEventListener('input', () => updateVal(false));
      range.addEventListener('change', () => updateVal(true));

      row.append(nameSpan, range);
      this.slidersBox.appendChild(row);
    }
  }

  renderToolsUI() {
    this.toolsRow.innerHTML = '';
    const overlays = this.block.data.overlays || {};
    const primaryId = this.block.data.fns?.[0]?.id || 'f1';

    const items = [
      {
        label: 'Akar',
        active: Boolean(overlays.roots),
        toggle: () => ({ roots: !overlays.roots })
      },
      {
        label: 'Titik Puncak',
        active: Boolean(overlays.extrema),
        toggle: () => ({ extrema: !overlays.extrema })
      },
      {
        label: 'Singgung (x=1)',
        active: Boolean(overlays.tangent),
        toggle: () => ({
          tangent: overlays.tangent ? null : { fnId: primaryId, x: 1 }
        })
      },
      {
        label: 'Integral [0..2]',
        active: Boolean(overlays.integral),
        toggle: () => ({
          integral: overlays.integral ? null : { fnId: primaryId, from: 0, to: 2 }
        })
      }
    ];

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.style.cssText = `padding:5px 10px;border-radius:999px;font-size:12px;cursor:pointer;border:1px solid ${
        item.active ? '#2563EB' : '#CBD5E1'
      };background:${item.active ? '#DBEAFE' : '#FFFFFF'};color:${
        item.active ? '#1D4ED8' : '#334155'
      };font-weight:${item.active ? '600' : '400'};`;

      btn.addEventListener('click', () => {
        const nextOverlays = { ...overlays, ...item.toggle() };
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { overlays: nextOverlays } },
          true
        );
        if (updated) {
          this.block = updated;
          this.renderToolsUI();
          this.render();
        }
      });

      this.toolsRow.appendChild(btn);
    }
  }

  recompileAll() {
    this.parseError = '';
    this.compiledFns = [];

    for (const fnItem of this.block.data.fns || []) {
      try {
        const evalFn = compileExpression(fnItem.expr);
        this.compiledFns.push({ ...fnItem, evalFn });
      } catch (err) {
        this.parseError = err.message;
        this.compiledFns.push({ ...fnItem, evalFn: null });
      }
    }

    if (this.parseError) {
      this.errorBox.textContent = this.parseError;
      this.errorBox.style.display = 'block';
    } else {
      this.errorBox.style.display = 'none';
    }
  }

  render() {
    this.renderer.render(this.block.data, this.block.view, this.compiledFns);
  }
}
