import {
  compute1DStats,
  computeRegression,
  normalPDF,
  normalRangeProbability
} from './stats-math.js';

function fmtNum(n) {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) < 1e-9) return '0';
  return Number(n.toFixed(2)).toString();
}

export class StatsCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 320;
    this.height = 230;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(220, Math.round(rect.width || 320));
    this.height = Math.max(170, Math.round(rect.height || 230));
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(data = {}, view = {}) {
    this.resize();
    const ctx = this.ctx;
    const color = view.color || '#0D9488';

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.width, this.height);

    if (data.mode === 'normal') {
      const norm = data.normal || { mean: 0, sd: 1, from: -1, to: 1 };
      this.drawNormalCurve(norm, color);
      return;
    }

    if (data.mode === 'scatter') {
      const pairs = (data.points || []).filter((p) => Array.isArray(p) && p.length === 2);
      const reg = computeRegression(pairs);
      if (!reg) {
        this.drawEmptyMessage('Masukkan minimal 2 pasangan data (x, y)');
        return;
      }
      this.drawScatter(reg, Boolean(data.regression), color);
      return;
    }

    const nums = (data.points || []).map((p) => (Array.isArray(p) ? p[0] : p));
    const stats = compute1DStats(nums);
    if (!stats) {
      this.drawEmptyMessage('Masukkan data angka untuk menampilkan grafik');
      return;
    }

    if (data.mode === 'boxplot') {
      this.drawBoxPlot(stats, color);
    } else {
      this.drawHistogram(stats, color);
    }
  }

  drawEmptyMessage(text) {
    const ctx = this.ctx;
    ctx.fillStyle = '#64748B';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, this.width * 0.5, this.height * 0.5);
    ctx.textAlign = 'left';
  }

  drawHistogram(stats, color) {
    const ctx = this.ctx;
    const pad = { left: 36, right: 16, top: 22, bottom: 32 };
    const plotW = this.width - pad.left - pad.right;
    const plotH = this.height - pad.top - pad.bottom;

    const maxCount = Math.max(1, ...stats.bins.map((b) => b.count));
    const barW = plotW / stats.bins.length;

    // Sumbu X dan Y
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';

    stats.bins.forEach((bin, i) => {
      const h = (bin.count / maxCount) * (plotH - 8);
      const x = pad.left + i * barW;
      const y = pad.top + plotH - h;

      ctx.fillStyle = `${color}CC`;
      ctx.fillRect(x + 2, y, Math.max(2, barW - 4), h);
      ctx.strokeStyle = color;
      ctx.strokeRect(x + 2, y, Math.max(2, barW - 4), h);

      if (bin.count > 0) {
        ctx.fillStyle = '#0F172A';
        ctx.fillText(String(bin.count), x + barW * 0.5, y - 4);
      }

      ctx.fillStyle = '#475569';
      ctx.fillText(fmtNum(bin.start), x, pad.top + plotH + 14);
      if (i === stats.bins.length - 1) {
        ctx.fillText(fmtNum(bin.end), x + barW, pad.top + plotH + 14);
      }
    });

    // Garis rata-rata (mean)
    const firstStart = stats.bins[0].start;
    const lastEnd = stats.bins[stats.bins.length - 1].end;
    const meanRatio = (stats.mean - firstStart) / Math.max(1e-6, lastEnd - firstStart);
    const meanX = pad.left + meanRatio * plotW;

    if (meanX >= pad.left && meanX <= pad.left + plotW) {
      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(meanX, pad.top);
      ctx.lineTo(meanX, pad.top + plotH);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillText(`x̄=${fmtNum(stats.mean)}`, meanX, pad.top - 6);
      ctx.restore();
    }

    ctx.textAlign = 'left';
  }

  drawBoxPlot(stats, color) {
    const ctx = this.ctx;
    const pad = { left: 26, right: 26, top: 30, bottom: 36 };
    const plotW = this.width - pad.left - pad.right;
    const axisY = this.height - pad.bottom;
    const centerY = pad.top + (axisY - pad.top) * 0.48;
    const boxH = 44;

    const span = Math.max(1e-6, stats.max - stats.min);
    const valToX = (v) => pad.left + ((v - stats.min) / span) * plotW;

    // Garis skala bawah
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, axisY);
    ctx.lineTo(pad.left + plotW, axisY);
    ctx.stroke();

    const xWMin = valToX(stats.whiskerMin);
    const xQ1 = valToX(stats.q1);
    const xMed = valToX(stats.median);
    const xQ3 = valToX(stats.q3);
    const xWMax = valToX(stats.whiskerMax);
    const xMean = valToX(stats.mean);

    // Garis whisker kiri dan kanan
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(xWMin, centerY);
    ctx.lineTo(xQ1, centerY);
    ctx.moveTo(xQ3, centerY);
    ctx.lineTo(xWMax, centerY);
    ctx.moveTo(xWMin, centerY - 12);
    ctx.lineTo(xWMin, centerY + 12);
    ctx.moveTo(xWMax, centerY - 12);
    ctx.lineTo(xWMax, centerY + 12);
    ctx.stroke();

    // Kotak Q1 - Q3
    ctx.fillStyle = `${color}33`;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillRect(xQ1, centerY - boxH * 0.5, Math.max(2, xQ3 - xQ1), boxH);
    ctx.strokeRect(xQ1, centerY - boxH * 0.5, Math.max(2, xQ3 - xQ1), boxH);

    // Garis Median (Q2)
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xMed, centerY - boxH * 0.5);
    ctx.lineTo(xMed, centerY + boxH * 0.5);
    ctx.stroke();

    // Titik Mean
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.arc(xMean, centerY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Titik Outlier
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    for (const out of stats.outliers) {
      const ox = valToX(out);
      ctx.beginPath();
      ctx.arc(ox, centerY, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Label angka Q1, Q2, Q3
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.fillText(`Q1:${fmtNum(stats.q1)}`, xQ1, centerY + boxH * 0.5 + 15);
    ctx.fillText(`Med:${fmtNum(stats.median)}`, xMed, centerY - boxH * 0.5 - 8);
    ctx.fillText(`Q3:${fmtNum(stats.q3)}`, xQ3, centerY + boxH * 0.5 + 15);
    ctx.fillStyle = '#475569';
    ctx.fillText(fmtNum(stats.min), pad.left, axisY + 15);
    ctx.fillText(fmtNum(stats.max), pad.left + plotW, axisY + 15);
    ctx.textAlign = 'left';
  }

  drawScatter(reg, showRegression, color) {
    const ctx = this.ctx;
    const pad = { left: 38, right: 18, top: 24, bottom: 30 };
    const plotW = this.width - pad.left - pad.right;
    const plotH = this.height - pad.top - pad.bottom;

    const xs = reg.pairs.map((p) => p[0]);
    const ys = reg.pairs.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const padX = (maxX - minX || 2) * 0.12;
    const padY = (maxY - minY || 2) * 0.12;
    const x0 = minX - padX;
    const x1 = maxX + padX;
    const y0 = minY - padY;
    const y1 = maxY + padY;

    const toSx = (x) => pad.left + ((x - x0) / (x1 - x0)) * plotW;
    const toSy = (y) => pad.top + plotH - ((y - y0) / (y1 - y0)) * plotH;

    // Sumbu koordinat
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Garis regresi linear
    if (showRegression) {
      const ry0 = reg.slope * x0 + reg.intercept;
      const ry1 = reg.slope * x1 + reg.intercept;
      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(toSx(x0), toSy(ry0));
      ctx.lineTo(toSx(x1), toSy(ry1));
      ctx.stroke();
      ctx.restore();

      const sign = reg.intercept >= 0 ? '+' : '-';
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `ŷ = ${fmtNum(reg.slope)}x ${sign} ${fmtNum(Math.abs(reg.intercept))}  (R²=${fmtNum(reg.r2)})`,
        pad.left + 6,
        pad.top - 7
      );
    }

    // Titik pencar
    ctx.fillStyle = color;
    for (const [px, py] of reg.pairs) {
      ctx.beginPath();
      ctx.arc(toSx(px), toSy(py), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawNormalCurve(norm, color) {
    const ctx = this.ctx;
    const mean = Number.isFinite(norm.mean) ? norm.mean : 0;
    const sd = Math.max(0.05, Number.isFinite(norm.sd) ? norm.sd : 1);
    const from = Number.isFinite(norm.from) ? norm.from : mean - sd;
    const to = Number.isFinite(norm.to) ? norm.to : mean + sd;

    const pad = { left: 20, right: 20, top: 26, bottom: 28 };
    const plotW = this.width - pad.left - pad.right;
    const plotH = this.height - pad.top - pad.bottom;

    const xMin = mean - 4 * sd;
    const xMax = mean + 4 * sd;
    const yMax = normalPDF(mean, mean, sd) * 1.12;

    const toSx = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const toSy = (y) => pad.top + plotH - (y / yMax) * plotH;
    const baseSy = toSy(0);

    // Arsiran area probabilitas [from, to]
    const low = Math.max(xMin, Math.min(from, to));
    const high = Math.min(xMax, Math.max(from, to));
    if (high > low) {
      ctx.save();
      ctx.fillStyle = `${color}38`;
      ctx.beginPath();
      ctx.moveTo(toSx(low), baseSy);
      const shadeSteps = 80;
      for (let i = 0; i <= shadeSteps; i++) {
        const x = low + (i / shadeSteps) * (high - low);
        ctx.lineTo(toSx(x), toSy(normalPDF(x, mean, sd)));
      }
      ctx.lineTo(toSx(high), baseSy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Sumbu dasar
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, baseSy);
    ctx.lineTo(pad.left + plotW, baseSy);
    ctx.stroke();

    // Kurva lonceng normal
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const sx = toSx(x);
      const sy = toSy(normalPDF(x, mean, sd));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Garis tengah mean
    const meanSx = toSx(mean);
    ctx.save();
    ctx.strokeStyle = '#64748B';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(meanSx, pad.top);
    ctx.lineTo(meanSx, baseSy);
    ctx.stroke();
    ctx.restore();

    const prob = normalRangeProbability(from, to, mean, sd);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `P(${fmtNum(Math.min(from, to))} ≤ X ≤ ${fmtNum(Math.max(from, to))}) = ${(prob * 100).toFixed(2)}%`,
      pad.left,
      16
    );

    ctx.fillStyle = '#475569';
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`μ=${fmtNum(mean)}`, meanSx, baseSy + 15);
    ctx.textAlign = 'left';
  }
}
