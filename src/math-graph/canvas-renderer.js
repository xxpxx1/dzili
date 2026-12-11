import {
  findRoots,
  findExtrema,
  numericalDerivative,
  numericalIntegral
} from './analyzer.js';

function niceStep(range, targetTicks = 7) {
  const rough = range / targetTicks;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
  const fraction = rough / pow10;

  let niceFraction = 1;
  if (fraction <= 1.5) niceFraction = 1;
  else if (fraction <= 3) niceFraction = 2;
  else if (fraction <= 7) niceFraction = 5;
  else niceFraction = 10;

  return niceFraction * pow10;
}

function formatTick(num) {
  if (Math.abs(num) < 1e-10) return '0';
  if (Math.abs(num) >= 1000 || (Math.abs(num) > 0 && Math.abs(num) < 0.01)) {
    return num.toExponential(1);
  }
  return Number(num.toFixed(3)).toString();
}

export class GraphCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 300;
    this.height = 220;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(200, Math.round(rect.width || 320));
    this.height = Math.max(160, Math.round(rect.height || 240));

    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  mathToScreen(mx, my, vp) {
    const [xMin, xMax, yMin, yMax] = vp;
    const sx = ((mx - xMin) / (xMax - xMin)) * this.width;
    const sy = this.height - ((my - yMin) / (yMax - yMin)) * this.height;
    return [sx, sy];
  }

  screenToMath(sx, sy, vp) {
    const [xMin, xMax, yMin, yMax] = vp;
    const mx = xMin + (sx / this.width) * (xMax - xMin);
    const my = yMin + ((this.height - sy) / this.height) * (yMax - yMin);
    return [mx, my];
  }

  render(blockData, blockView, compiledFns) {
    this.resize();
    const ctx = this.ctx;
    const vp = blockView.vp || [-6, 6, -4, 8];
    const [xMin, xMax] = vp;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.width, this.height);

    if (blockView.grid !== false) {
      this.drawGridAndAxes(vp);
    }

    const scope = {};
    for (const s of blockData.sliders || []) {
      scope[s.sym] = s.val;
    }

    const overlays = blockData.overlays || {};

    if (overlays.integral && overlays.integral.fnId) {
      const target = compiledFns.find((item) => item.id === overlays.integral.fnId && item.on);
      if (target && target.evalFn) {
        this.drawIntegral(
          target.evalFn,
          overlays.integral.from,
          overlays.integral.to,
          vp,
          scope,
          target.color
        );
      }
    }

    for (const item of compiledFns) {
      if (!item.on || !item.evalFn) continue;
      this.drawCurve(item.evalFn, vp, scope, item.color);

      if (overlays.roots) {
        const roots = findRoots(item.evalFn, xMin, xMax, scope);
        for (const r of roots) {
          this.drawPointMarker(r.x, 0, vp, '#DC2626', `(${formatTick(r.x)}, 0)`);
        }
      }

      if (overlays.extrema) {
        const extrema = findExtrema(item.evalFn, xMin, xMax, scope);
        for (const ex of extrema) {
          this.drawPointMarker(
            ex.x,
            ex.y,
            vp,
            '#059669',
            `(${formatTick(ex.x)}, ${formatTick(ex.y)})`
          );
        }
      }
    }

    if (overlays.tangent && overlays.tangent.fnId) {
      const target = compiledFns.find((item) => item.id === overlays.tangent.fnId && item.on);
      if (target && target.evalFn && Number.isFinite(overlays.tangent.x)) {
        this.drawTangent(target.evalFn, overlays.tangent.x, vp, scope);
      }
    }
  }

  drawGridAndAxes(vp) {
    const ctx = this.ctx;
    const [xMin, xMax, yMin, yMax] = vp;
    const xStep = niceStep(xMax - xMin, Math.max(5, Math.floor(this.width / 55)));
    const yStep = niceStep(yMax - yMin, Math.max(4, Math.floor(this.height / 50)));

    ctx.lineWidth = 1;
    ctx.font = '11px system-ui, -apple-system, sans-serif';

    const firstX = Math.ceil(xMin / xStep) * xStep;
    for (let gx = firstX; gx <= xMax; gx += xStep) {
      const [sx] = this.mathToScreen(gx, 0, vp);
      ctx.strokeStyle = Math.abs(gx) < 1e-10 ? '#64748B' : '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
      ctx.stroke();
    }

    const firstY = Math.ceil(yMin / yStep) * yStep;
    for (let gy = firstY; gy <= yMax; gy += yStep) {
      const [, sy] = this.mathToScreen(0, gy, vp);
      ctx.strokeStyle = Math.abs(gy) < 1e-10 ? '#64748B' : '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
      ctx.stroke();
    }

    const [axisX, axisY] = this.mathToScreen(0, 0, vp);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;

    if (axisY >= 0 && axisY <= this.height) {
      ctx.beginPath();
      ctx.moveTo(0, axisY);
      ctx.lineTo(this.width, axisY);
      ctx.stroke();
    }
    if (axisX >= 0 && axisX <= this.width) {
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, this.height);
      ctx.stroke();
    }

    ctx.fillStyle = '#475569';
    const labelYPos = Math.min(Math.max(axisY + 14, 14), this.height - 6);
    for (let gx = firstX; gx <= xMax; gx += xStep) {
      if (Math.abs(gx) < 1e-10) continue;
      const [sx] = this.mathToScreen(gx, 0, vp);
      ctx.fillText(formatTick(gx), sx - 8, labelYPos);
    }

    const labelXPos = Math.min(Math.max(axisX + 6, 6), this.width - 34);
    for (let gy = firstY; gy <= yMax; gy += yStep) {
      if (Math.abs(gy) < 1e-10) continue;
      const [, sy] = this.mathToScreen(0, gy, vp);
      ctx.fillText(formatTick(gy), labelXPos, sy + 4);
    }
  }

  drawCurve(evalFn, vp, scope, color) {
    const ctx = this.ctx;
    const [xMin, xMax] = vp;
    const steps = Math.max(300, Math.round(this.width * 1.5));
    const dx = (xMax - xMin) / steps;

    ctx.strokeStyle = color || '#2563EB';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    let penDown = false;
    let prevY = NaN;
    let prevSy = NaN;

    for (let i = 0; i <= steps; i++) {
      const mx = xMin + i * dx;
      const my = evalFn(mx, scope);

      if (!Number.isFinite(my) || Math.abs(my) > 1e6) {
        penDown = false;
        prevY = NaN;
        continue;
      }

      const [sx, sy] = this.mathToScreen(mx, my, vp);
      const isAsymptoteJump =
        penDown &&
        Math.abs(sy - prevSy) > this.height * 0.75 &&
        my * prevY < 0;

      if (!penDown || isAsymptoteJump) {
        ctx.moveTo(sx, sy);
        penDown = true;
      } else {
        ctx.lineTo(sx, sy);
      }

      prevY = my;
      prevSy = sy;
    }

    ctx.stroke();
  }

  drawTangent(evalFn, x0, vp, scope) {
    const y0 = evalFn(x0, scope);
    const slope = numericalDerivative(evalFn, x0, scope);
    if (!Number.isFinite(y0) || !Number.isFinite(slope)) return;

    const tangentFn = (x) => y0 + slope * (x - x0);
    this.ctx.save();
    this.ctx.setLineDash([6, 4]);
    this.drawCurve(tangentFn, vp, scope, '#D97706');
    this.ctx.restore();

    this.drawPointMarker(x0, y0, vp, '#D97706', `m=${formatTick(slope)}`);
  }

  drawIntegral(evalFn, fromX, toX, vp, scope, color) {
    if (!Number.isFinite(fromX) || !Number.isFinite(toX) || fromX === toX) return;
    const start = Math.min(fromX, toX);
    const end = Math.max(fromX, toX);
    const area = numericalIntegral(evalFn, fromX, toX, scope);
    if (!Number.isFinite(area)) return;

    const ctx = this.ctx;
    const steps = 120;
    const dx = (end - start) / steps;
    const [startSx, zeroSy] = this.mathToScreen(start, 0, vp);
    const [endSx] = this.mathToScreen(end, 0, vp);

    ctx.save();
    ctx.fillStyle = `${color || '#2563EB'}28`;
    ctx.beginPath();
    ctx.moveTo(startSx, zeroSy);

    for (let i = 0; i <= steps; i++) {
      const mx = start + i * dx;
      const my = evalFn(mx, scope);
      if (Number.isFinite(my)) {
        const [sx, sy] = this.mathToScreen(mx, my, vp);
        ctx.lineTo(sx, sy);
      }
    }

    ctx.lineTo(endSx, zeroSy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`∫ [${formatTick(fromX)}, ${formatTick(toX)}] = ${formatTick(area)}`, 10, 18);
    ctx.restore();
  }

  drawPointMarker(mx, my, vp, color, label) {
    const [sx, sy] = this.mathToScreen(mx, my, vp);
    if (sx < -10 || sx > this.width + 10 || sy < -10 || sy > this.height + 10) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (label) {
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(label, sx + 7, sy - 6);
    }
    ctx.restore();
  }
}
