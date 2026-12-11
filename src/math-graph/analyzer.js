export function numericalDerivative(fn, x0, scope = {}) {
  const h = 1e-5;
  const yPlus = fn(x0 + h, scope);
  const yMinus = fn(x0 - h, scope);
  if (!Number.isFinite(yPlus) || !Number.isFinite(yMinus)) return NaN;
  return (yPlus - yMinus) / (2 * h);
}

export function numericalIntegral(fn, a, b, scope = {}, steps = 200) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return 0;
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let sum = fn(a, scope) + fn(b, scope);

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const y = fn(x, scope);
    if (!Number.isFinite(y)) return NaN;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }

  return (h / 3) * sum;
}

function bisectRoot(fn, left, right, scope, iterations = 28) {
  let a = left;
  let b = right;
  let fa = fn(a, scope);
  let fb = fn(b, scope);

  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
  if (Math.abs(fa) < 1e-9) return a;
  if (Math.abs(fb) < 1e-9) return b;
  if (fa * fb > 0) return null;

  for (let i = 0; i < iterations; i++) {
    const mid = (a + b) * 0.5;
    const fmid = fn(mid, scope);
    if (!Number.isFinite(fmid)) return null;
    if (Math.abs(fmid) < 1e-9) return mid;
    if (fa * fmid < 0) {
      b = mid;
      fb = fmid;
    } else {
      a = mid;
      fa = fmid;
    }
  }

  const root = (a + b) * 0.5;
  // Filter asimtot semu (lompatan diskontinu)
  return Math.abs(fn(root, scope)) < 0.05 ? root : null;
}

export function findRoots(fn, xMin, xMax, scope = {}, samples = 240) {
  const roots = [];
  const step = (xMax - xMin) / samples;
  let prevX = xMin;
  let prevY = fn(prevX, scope);

  for (let i = 1; i <= samples; i++) {
    const currX = xMin + i * step;
    const currY = fn(currX, scope);

    if (Number.isFinite(prevY) && Number.isFinite(currY)) {
      if (Math.abs(prevY) < 1e-7) {
        roots.push({ x: prevX, y: 0 });
      } else if (prevY * currY < 0) {
        const r = bisectRoot(fn, prevX, currX, scope);
        if (r !== null) {
          const isDuplicate = roots.some((item) => Math.abs(item.x - r) < step * 0.5);
          if (!isDuplicate) roots.push({ x: r, y: 0 });
        }
      }
    }

    prevX = currX;
    prevY = currY;
  }

  return roots.slice(0, 12);
}

export function findExtrema(fn, xMin, xMax, scope = {}, samples = 240) {
  const derivFn = (x, sc) => numericalDerivative(fn, x, sc);
  const critPoints = findRoots(derivFn, xMin, xMax, scope, samples);
  const extrema = [];

  for (const pt of critPoints) {
    const y = fn(pt.x, scope);
    if (!Number.isFinite(y) || Math.abs(y) > 1e5) continue;

    const dLeft = derivFn(pt.x - 1e-3, scope);
    const dRight = derivFn(pt.x + 1e-3, scope);

    if (dLeft > 0 && dRight < 0) {
      extrema.push({ x: pt.x, y, kind: 'max' });
    } else if (dLeft < 0 && dRight > 0) {
      extrema.push({ x: pt.x, y, kind: 'min' });
    }
  }

  return extrema.slice(0, 10);
}
