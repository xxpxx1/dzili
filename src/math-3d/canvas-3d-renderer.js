export class Shape3DCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 320;
    this.height = 250;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(220, Math.round(rect.width || 320));
    this.height = Math.max(180, Math.round(rect.height || 250));
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  projectPoint([x, y, z], camera, maxRadius) {
    const { rotX = 0.45, rotY = -0.62, zoom = 1 } = camera;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;

    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const norm = Math.max(maxRadius, 0.1);
    const zNorm = z2 / norm;
    const fov = 4.5;
    const persp = fov / Math.max(0.6, fov - zNorm);
    const baseScale = (Math.min(this.width, this.height) * 0.34 * zoom) / norm;

    return {
      sx: this.width * 0.5 + x1 * baseScale * persp,
      sy: this.height * 0.5 - y2 * baseScale * persp,
      z: z2
    };
  }

  render(geom, view = {}) {
    this.resize();
    const ctx = this.ctx;
    const camera = view.camera || { rotX: 0.45, rotY: -0.62, zoom: 1 };
    const guides = view.guides || {};

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.width, this.height);

    let maxRadius = 1;
    for (const [vx, vy, vz] of geom.vertices) {
      const r = Math.hypot(vx, vy, vz);
      if (r > maxRadius) maxRadius = r;
    }

    const projected = geom.vertices.map((v) => this.projectPoint(v, camera, maxRadius));

    // 1. Gambar semua rusuk sebagai garis putus-putus (terlihat untuk sisi belakang)
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    for (const [a, b] of geom.edges) {
      const p1 = projected[a];
      const p2 = projected[b];
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Urutkan sisi dari terjauh ke terdekat (Painter's algorithm)
    const sortedFaces = geom.faces
      .map((f) => {
        const avgZ = f.idx.reduce((acc, idx) => acc + projected[idx].z, 0) / f.idx.length;
        return { ...f, avgZ };
      })
      .sort((a, b) => a.avgZ - b.avgZ);

    for (const face of sortedFaces) {
      ctx.beginPath();
      face.idx.forEach((vIdx, i) => {
        const pt = projected[vIdx];
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      });
      ctx.closePath();

      const shade = Math.max(0.08, Math.min(0.24, 0.15 + (face.avgZ / maxRadius) * 0.06));
      ctx.fillStyle = `rgba(37, 99, 235, ${shade.toFixed(2)})`;
      ctx.fill();

      if (face.stroke) {
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
    }

    // 3. Gambar diagonal bidang & diagonal ruang jika diaktifkan
    if (guides.faceDiag && geom.faceDiag) {
      this.drawGuideLine(projected, geom.faceDiag.line, '#059669');
    }
    if (guides.spaceDiag && geom.spaceDiag) {
      this.drawGuideLine(projected, geom.spaceDiag.line, '#DC2626');
    }

    // 4. Gambar label ukuran dimensi
    if (guides.labels !== false && Array.isArray(geom.labels)) {
      ctx.save();
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      for (const item of geom.labels) {
        const pt = this.projectPoint(item.pos, camera, maxRadius);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(pt.sx - 2, pt.sy - 11, item.text.length * 7 + 6, 15);
        ctx.fillStyle = '#0F172A';
        ctx.fillText(item.text, pt.sx + 1, pt.sy + 1);
      }
      ctx.restore();
    }
  }

  drawGuideLine(projected, [i1, i2], color) {
    const p1 = projected[i1];
    const p2 = projected[i2];
    if (!p1 || !p2) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();

    ctx.fillStyle = color;
    for (const pt of [p1, p2]) {
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
