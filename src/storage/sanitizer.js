const ALLOWED_SHAPES = new Set([
  'cube',
  'cuboid',
  'cylinder',
  'cone',
  'sphere',
  'pyramid',
  'prism'
]);

function clampNumber(val, min, max, fallback) {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function isValidHexColor(color) {
  return typeof color === 'string' && /^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(color);
}

export function sanitizeMathBlock(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim()
    : `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  if (raw.type === 'text') {
    return {
      id,
      type: 'text',
      content: typeof raw.content === 'string' ? raw.content : ''
    };
  }

  const base = {
    id,
    type: raw.type,
    v: Number.isInteger(raw.v) ? raw.v : 1,
    data: raw.data && typeof raw.data === 'object' ? { ...raw.data } : {},
    view: raw.view && typeof raw.view === 'object' ? { ...raw.view } : {}
  };

  if (base.type === 'math_graph') {
    const fns = Array.isArray(base.data.fns) ? base.data.fns.slice(0, 5) : [];
    base.data.fns = fns.map((fn, i) => ({
      id: typeof fn?.id === 'string' ? fn.id : `f${i + 1}`,
      expr: typeof fn?.expr === 'string' ? fn.expr.slice(0, 120) : 'x',
      color: isValidHexColor(fn?.color) ? fn.color : '#2563EB',
      on: fn?.on !== false
    }));

    const sliders = Array.isArray(base.data.sliders) ? base.data.sliders.slice(0, 6) : [];
    base.data.sliders = sliders
      .filter((s) => s && typeof s.sym === 'string' && /^[a-zA-Z]$/.test(s.sym) && s.sym !== 'x')
      .map((s) => ({
        sym: s.sym,
        val: clampNumber(s.val, -1000, 1000, 1),
        min: clampNumber(s.min, -1000, 1000, -5),
        max: clampNumber(s.max, -1000, 1000, 5),
        step: clampNumber(s.step, 0.01, 100, 0.5)
      }));

    base.data.overlays = base.data.overlays && typeof base.data.overlays === 'object'
      ? base.data.overlays
      : { roots: false, extrema: false, tangent: null, integral: null };

    const defaultVp = [-6, 6, -4, 8];
    const vp = Array.isArray(base.view.vp) && base.view.vp.length === 4 ? base.view.vp : defaultVp;
    base.view.vp = vp.map((n, idx) => clampNumber(n, -100000, 100000, defaultVp[idx]));
    base.view.grid = base.view.grid !== false;
    return base;
  }

  if (base.type === 'math_3d') {
    base.data.shape = ALLOWED_SHAPES.has(base.data.shape) ? base.data.shape : 'cube';
    const rawDims = base.data.dims && typeof base.data.dims === 'object' ? base.data.dims : { s: 5 };
    const cleanDims = {};
    for (const [key, val] of Object.entries(rawDims)) {
      cleanDims[key] = clampNumber(val, 0.01, 10000, 5);
    }
    base.data.dims = Object.keys(cleanDims).length > 0 ? cleanDims : { s: 5 };

    const cam = base.view.camera && typeof base.view.camera === 'object' ? base.view.camera : {};
    base.view.camera = {
      rotX: clampNumber(cam.rotX, -Math.PI * 2, Math.PI * 2, 0.45),
      rotY: clampNumber(cam.rotY, -Math.PI * 2, Math.PI * 2, -0.62),
      zoom: clampNumber(cam.zoom, 0.2, 5, 1.0)
    };
    base.view.guides = base.view.guides && typeof base.view.guides === 'object'
      ? base.view.guides
      : { net: false, faceDiag: false, spaceDiag: false, labels: true };
    return base;
  }

  if (base.type === 'math_stats') {
    const allowedModes = new Set(['histogram', 'boxplot', 'scatter', 'normal']);
    base.data.mode = allowedModes.has(base.data.mode) ? base.data.mode : 'histogram';
    const rawPoints = Array.isArray(base.data.points) ? base.data.points.slice(0, 500) : [];
    base.data.points = rawPoints.filter(
      (pt) => Number.isFinite(pt) || (Array.isArray(pt) && pt.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
    );
    base.data.regression = Boolean(base.data.regression);

    const rawNorm = base.data.normal && typeof base.data.normal === 'object' ? base.data.normal : {};
    base.data.normal = {
      mean: clampNumber(rawNorm.mean, -100000, 100000, 0),
      sd: clampNumber(rawNorm.sd, 0.01, 100000, 1),
      from: clampNumber(rawNorm.from, -100000, 100000, -1),
      to: clampNumber(rawNorm.to, -100000, 100000, 1)
    };

    base.view.color = isValidHexColor(base.view.color) ? base.view.color : '#0D9488';
    base.view.showStats = base.view.showStats !== false;
    return base;
  }

  if (base.type === 'math_sketch') {
    const rawStrokes = Array.isArray(base.data.strokes) ? base.data.strokes.slice(0, 500) : [];
    base.data.strokes = rawStrokes
      .filter((st) => st && Array.isArray(st.pts))
      .map((st) => ({
        c: isValidHexColor(st.c) ? st.c : '#1E293B',
        w: clampNumber(st.w, 1, 24, 2),
        pts: st.pts.filter((n) => Number.isFinite(n)).map((n) => Math.round(n))
      }));
    base.view.ratio = typeof base.view.ratio === 'string' ? base.view.ratio : '16:9';
    base.view.bg = typeof base.view.bg === 'string' ? base.view.bg : 'grid';
    return base;
  }

  return null;
}
