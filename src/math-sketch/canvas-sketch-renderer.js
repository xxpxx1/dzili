export const LOGICAL_W = 800;
export const LOGICAL_H = 450;

export class SketchCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cssWidth = 320;
    this.cssHeight = 180;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = Math.max(220, Math.round(rect.width || 320));
    this.cssHeight = Math.round(this.cssWidth * (LOGICAL_H / LOGICAL_W));

    this.canvas.style.height = `${this.cssHeight}px`;
    this.canvas.width = this.cssWidth * dpr;
    this.canvas.height = this.cssHeight * dpr;

    const scaleX = (this.cssWidth * dpr) / LOGICAL_W;
    const scaleY = (this.cssHeight * dpr) / LOGICAL_H;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const rx = (clientX - rect.left) / Math.max(1, rect.width);
    const ry = (clientY - rect.top) / Math.max(1, rect.height);
    return [
      Math.max(0, Math.min(LOGICAL_W, Math.round(rx * LOGICAL_W))),
      Math.max(0, Math.min(LOGICAL_H, Math.round(ry * LOGICAL_H)))
    ];
  }

  render(data = {}, view = {}, liveStroke = null) {
    this.resize();
    const ctx = this.ctx;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    this.drawBackground(view.bg || 'grid');

    const strokes = Array.isArray(data.strokes) ? data.strokes : [];
    for (const stroke of strokes) {
      this.drawStroke(stroke);
    }

    if (liveStroke) {
      this.drawStroke(liveStroke);
    }
  }

  drawBackground(bgType) {
    if (bgType === 'blank') return;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;

    const step = 25;
    if (bgType === 'grid') {
      for (let x = step; x < LOGICAL_W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_H);
        ctx.stroke();
      }
    }

    for (let y = step; y < LOGICAL_H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawStroke(stroke) {
    const pts = stroke?.pts;
    if (!Array.isArray(pts) || pts.length < 2) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = stroke.c || '#1E293B';
    ctx.fillStyle = stroke.c || '#1E293B';
    ctx.lineWidth = stroke.w || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (pts.length === 2) {
      ctx.beginPath();
      ctx.arc(pts[0], pts[1], Math.max(1, (stroke.w || 2) * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);

    if (pts.length === 4) {
      ctx.lineTo(pts[2], pts[3]);
    } else {
      for (let i = 2; i + 3 < pts.length; i += 2) {
        const midX = (pts[i] + pts[i + 2]) * 0.5;
        const midY = (pts[i + 1] + pts[i + 3]) * 0.5;
        ctx.quadraticCurveTo(pts[i], pts[i + 1], midX, midY);
      }
      const last = pts.length - 2;
      ctx.lineTo(pts[last], pts[last + 1]);
    }

    ctx.stroke();
    ctx.restore();
  }
}
