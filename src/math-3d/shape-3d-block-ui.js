import { SHAPE_META, buildShapeGeometry } from './shapes.js';
import { Shape3DCanvasRenderer } from './canvas-3d-renderer.js';

function fmt(num) {
  return Number(num.toFixed(2)).toLocaleString('id-ID');
}

export class Shape3DBlockUI {
  constructor(container, block, session) {
    this.container = container;
    this.block = block;
    this.session = session;
    this.geom = null;
    this.dragging = false;
    this.lastPt = { x: 0, y: 0 };

    this.buildDOM();
    this.recomputeAndRender();
  }

  buildDOM() {
    this.container.innerHTML = '';
    this.container.style.cssText =
      'border:1px solid #CBD5E1;border-radius:12px;background:#F8FAFC;padding:10px;margin:10px 0;font-family:system-ui,-apple-system,sans-serif;';

    // 1. Pemilih bentuk bangun ruang
    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px;';

    this.shapeSelect = document.createElement('select');
    this.shapeSelect.style.cssText =
      'flex:1;padding:6px 10px;border:1px solid #94A3B8;border-radius:8px;font-size:14px;background:#FFF;font-weight:600;color:#0F172A;';

    for (const [key, meta] of Object.entries(SHAPE_META)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = meta.label;
      if (key === this.block.data.shape) opt.selected = true;
      this.shapeSelect.appendChild(opt);
    }

    this.resetCamBtn = document.createElement('button');
    this.resetCamBtn.type = 'button';
    this.resetCamBtn.textContent = 'Reset Sudut';
    this.resetCamBtn.style.cssText =
      'padding:6px 10px;border:1px solid #CBD5E1;border-radius:8px;background:#FFF;font-size:12px;cursor:pointer;';

    topRow.append(this.shapeSelect, this.resetCamBtn);

    // 2. Kanvas 3D interaktif
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText =
      'width:100%;height:250px;display:block;border-radius:8px;border:1px solid #E2E8F0;touch-action:none;cursor:grab;';
    this.renderer = new Shape3DCanvasRenderer(this.canvas);

    // 3. Input dimensi dinamis
    this.dimsRow = document.createElement('div');
    this.dimsRow.style.cssText =
      'display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin-top:8px;';

    // 4. Kartu hasil hitung otomatis (Volume, Luas, Diagonal)
    this.metricsBox = document.createElement('div');
    this.metricsBox.style.cssText =
      'display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;padding:8px 10px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;font-size:13px;color:#1E3A8A;';

    // 5. Tombol garis bantu
    this.guidesRow = document.createElement('div');
    this.guidesRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';

    this.container.append(
      topRow,
      this.canvas,
      this.dimsRow,
      this.metricsBox,
      this.guidesRow
    );

    this.bindEvents();
    this.renderDimsInputs();
    this.renderGuidesUI();
  }

  bindEvents() {
    this.shapeSelect.addEventListener('change', () => {
      const nextShape = this.shapeSelect.value;
      const defaultDims = { ...SHAPE_META[nextShape].defaultDims };
      const updated = this.session.updateBlock(
        this.block.id,
        { data: { shape: nextShape, dims: defaultDims } },
        true
      );
      if (updated) {
        this.block = updated;
        this.renderDimsInputs();
        this.recomputeAndRender();
        this.renderGuidesUI();
      }
    });

    this.resetCamBtn.addEventListener('click', () => {
      const updated = this.session.updateBlock(
        this.block.id,
        { view: { camera: { rotX: 0.45, rotY: -0.62, zoom: 1.0 } } },
        true
      );
      if (updated) {
        this.block = updated;
        this.renderer.render(this.geom, this.block.view);
      }
    });

    // Rotasi 3D dengan drag jari / mouse
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.lastPt = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPt.x;
      const dy = e.clientY - this.lastPt.y;
      this.lastPt = { x: e.clientX, y: e.clientY };

      const cam = this.block.view.camera || { rotX: 0.45, rotY: -0.62, zoom: 1 };
      const nextCam = {
        ...cam,
        rotY: cam.rotY + dx * 0.012,
        rotX: Math.max(-1.45, Math.min(1.45, cam.rotX + dy * 0.012))
      };

      const updated = this.session.updateBlock(
        this.block.id,
        { view: { camera: nextCam } },
        false
      );
      if (updated) {
        this.block = updated;
        this.renderer.render(this.geom, this.block.view);
      }
    });

    const stopDrag = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.canvas.hasPointerCapture?.(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
      const updated = this.session.updateBlock(
        this.block.id,
        { view: { camera: { ...this.block.view.camera } } },
        true
      );
      if (updated) this.block = updated;
    };

    this.canvas.addEventListener('pointerup', stopDrag);
    this.canvas.addEventListener('pointercancel', stopDrag);
  }

  renderDimsInputs() {
    this.dimsRow.innerHTML = '';
    const meta = SHAPE_META[this.block.data.shape] || SHAPE_META.cube;
    const dims = this.block.data.dims || meta.defaultDims;

    for (const field of meta.fields) {
      const wrap = document.createElement('label');
      wrap.style.cssText =
        'display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;background:#FFF;padding:5px 8px;border-radius:8px;border:1px solid #E2E8F0;';

      const lbl = document.createElement('span');
      lbl.textContent = field.label;

      const input = document.createElement('input');
      input.type = 'number';
      input.step = '0.5';
      input.min = '0.1';
      input.max = '10000';
      input.value = String(dims[field.key] ?? 5);
      input.style.cssText =
        'border:none;outline:none;font-size:14px;font-weight:700;color:#0F172A;width:100%;';

      const applyDim = (recordHistory) => {
        const val = Number(input.value);
        if (!Number.isFinite(val) || val <= 0) return;
        const nextDims = { ...this.block.data.dims, [field.key]: val };
        const updated = this.session.updateBlock(
          this.block.id,
          { data: { dims: nextDims } },
          recordHistory
        );
        if (updated) {
          this.block = updated;
          this.recomputeAndRender();
        }
      };

      input.addEventListener('input', () => applyDim(false));
      input.addEventListener('change', () => applyDim(true));

      wrap.append(lbl, input);
      this.dimsRow.appendChild(wrap);
    }
  }

  renderGuidesUI() {
    this.guidesRow.innerHTML = '';
    const guides = this.block.view.guides || {};

    const buttons = [
      { key: 'labels', label: 'Label Ukuran', visible: true },
      { key: 'faceDiag', label: this.geom?.faceDiag?.label || 'Diagonal Bidang', visible: Boolean(this.geom?.faceDiag) },
      { key: 'spaceDiag', label: this.geom?.spaceDiag?.label || 'Diagonal Ruang', visible: Boolean(this.geom?.spaceDiag) }
    ];

    for (const item of buttons) {
      if (!item.visible) continue;
      const active = item.key === 'labels' ? guides.labels !== false : Boolean(guides[item.key]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.style.cssText = `padding:5px 10px;border-radius:999px;font-size:12px;cursor:pointer;border:1px solid ${
        active ? '#2563EB' : '#CBD5E1'
      };background:${active ? '#DBEAFE' : '#FFFFFF'};color:${
        active ? '#1D4ED8' : '#334155'
      };font-weight:${active ? '600' : '400'};`;

      btn.addEventListener('click', () => {
        const nextGuides = { ...guides, [item.key]: !active };
        const updated = this.session.updateBlock(
          this.block.id,
          { view: { guides: nextGuides } },
          true
        );
        if (updated) {
          this.block = updated;
          this.renderGuidesUI();
          this.renderer.render(this.geom, this.block.view);
        }
      });

      this.guidesRow.appendChild(btn);
    }
  }

  recomputeAndRender() {
    this.geom = buildShapeGeometry(this.block.data.shape, this.block.data.dims);
    const { volume, area } = this.geom.metrics;

    let html = `<span><strong>Volume:</strong> ${fmt(volume)}</span><span><strong>Luas Permukaan:</strong> ${fmt(area)}</span>`;
    if (this.geom.faceDiag) {
      html += `<span><strong>${this.geom.faceDiag.label}:</strong> ${fmt(this.geom.faceDiag.value)}</span>`;
    }
    if (this.geom.spaceDiag) {
      html += `<span><strong>${this.geom.spaceDiag.label}:</strong> ${fmt(this.geom.spaceDiag.value)}</span>`;
    }
    this.metricsBox.innerHTML = html;

    this.renderer.render(this.geom, this.block.view);
  }
}
