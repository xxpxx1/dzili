import { compileExpression, GraphCanvasRenderer } from '../math-graph/index.js';
import { buildShapeGeometry, Shape3DCanvasRenderer } from '../math-3d/index.js';
import { StatsCanvasRenderer } from '../math-stats/index.js';
import { SketchCanvasRenderer } from '../math-sketch/index.js';

function createOffscreenCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Sediakan ukuran virtual agar metode resize() pada renderer bekerja tanpa DOM
  canvas.getBoundingClientRect = () => ({
    width,
    height,
    top: 0,
    left: 0,
    right: width,
    bottom: height
  });
  return canvas;
}

export function rasterizeMathBlock(block, width = 680, height = 380) {
  if (!block || block.type === 'text') return null;

  if (block.type === 'math_graph') {
    const canvas = createOffscreenCanvas(width, height);
    const renderer = new GraphCanvasRenderer(canvas);
    const compiledFns = (block.data?.fns || []).map((fnItem) => {
      try {
        return { ...fnItem, evalFn: compileExpression(fnItem.expr) };
      } catch {
        return { ...fnItem, evalFn: null };
      }
    });
    renderer.render(block.data || {}, block.view || {}, compiledFns);
    return canvas;
  }

  if (block.type === 'math_3d') {
    const canvas = createOffscreenCanvas(width, height);
    const renderer = new Shape3DCanvasRenderer(canvas);
    const geom = buildShapeGeometry(block.data?.shape, block.data?.dims);
    renderer.render(geom, block.view || {});
    return canvas;
  }

  if (block.type === 'math_stats') {
    const canvas = createOffscreenCanvas(width, height);
    const renderer = new StatsCanvasRenderer(canvas);
    renderer.render(block.data || {}, block.view || {});
    return canvas;
  }

  if (block.type === 'math_sketch') {
    const sketchHeight = Math.round(width * (9 / 16));
    const canvas = createOffscreenCanvas(width, sketchHeight);
    const renderer = new SketchCanvasRenderer(canvas);
    renderer.render(block.data || {}, block.view || {}, null);
    return canvas;
  }

  return null;
}
