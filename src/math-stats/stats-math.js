function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function compute1DStats(rawValues) {
  const values = rawValues.filter((v) => Number.isFinite(v));
  const n = values.length;
  if (n === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;

  // Modus
  const freqMap = new Map();
  let maxFreq = 0;
  for (const v of values) {
    const f = (freqMap.get(v) || 0) + 1;
    freqMap.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = [];
  if (maxFreq > 1) {
    for (const [val, f] of freqMap.entries()) {
      if (f === maxFreq) modes.push(val);
    }
  }

  // Simpangan baku sampel (s) dan populasi (sigma)
  const sqDiffSum = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  const stdDev = n > 1 ? Math.sqrt(sqDiffSum / (n - 1)) : 0;

  // Batas whisker & pencilan (outlier)
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const nonOutliers = sorted.filter((v) => v >= lowerFence && v <= upperFence);
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);
  const whiskerMin = nonOutliers.length > 0 ? nonOutliers[0] : sorted[0];
  const whiskerMax = nonOutliers.length > 0 ? nonOutliers[nonOutliers.length - 1] : sorted[n - 1];

  // Kelas histogram (aturan Sturges)
  const min = sorted[0];
  const max = sorted[n - 1];
  const binCount = min === max ? 1 : Math.min(12, Math.max(4, Math.ceil(Math.log2(n) + 1)));
  const span = min === max ? 1 : max - min;
  const binWidth = span / binCount;
  const bins = [];

  for (let i = 0; i < binCount; i++) {
    const start = min === max ? min - 0.5 : min + i * binWidth;
    const end = min === max ? max + 0.5 : start + binWidth;
    bins.push({ start, end, count: 0 });
  }

  for (const v of sorted) {
    if (min === max) {
      bins[0].count++;
    } else {
      let idx = Math.floor((v - min) / binWidth);
      if (idx >= binCount) idx = binCount - 1;
      bins[idx].count++;
    }
  }

  return {
    n,
    min,
    max,
    mean,
    median,
    modes,
    q1,
    q3,
    iqr,
    stdDev,
    whiskerMin,
    whiskerMax,
    outliers,
    bins
  };
}

export function computeRegression(rawPairs) {
  const pairs = rawPairs.filter(
    (p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
  );
  const n = pairs.length;
  if (n < 2) return null;

  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of pairs) {
    sumX += x;
    sumY += y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pairs) {
    const dx = x - meanX;
    const dy = y - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = meanY - slope * meanX;
  const denom = Math.sqrt(sxx * syy);
  const r = denom === 0 ? 0 : sxy / denom;

  return {
    n,
    pairs,
    meanX,
    meanY,
    slope,
    intercept,
    r,
    r2: r * r
  };
}

function erfApprox(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalPDF(x, mean = 0, sd = 1) {
  const s = Math.max(1e-6, sd);
  const z = (x - mean) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

export function normalCDF(x, mean = 0, sd = 1) {
  const s = Math.max(1e-6, sd);
  const z = (x - mean) / (s * Math.SQRT2);
  return 0.5 * (1 + erfApprox(z));
}

export function normalRangeProbability(from, to, mean = 0, sd = 1) {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  return Math.max(0, normalCDF(high, mean, sd) - normalCDF(low, mean, sd));
}
