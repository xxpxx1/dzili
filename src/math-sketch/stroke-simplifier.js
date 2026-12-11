function perpendicularDist(pt, lineStart, lineEnd) {
  const dx = lineEnd[0] - lineStart[0];
  const dy = lineEnd[1] - lineStart[1];
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return Math.hypot(pt[0] - lineStart[0], pt[1] - lineStart[1]);
  }

  const num = Math.abs(
    dy * pt[0] - dx * pt[1] + lineEnd[0] * lineStart[1] - lineEnd[1] * lineStart[0]
  );
  return num / Math.sqrt(lenSq);
}

function rdpRecursive(points, epsilon) {
  if (points.length <= 2) return points;

  let maxDist = 0;
  let index = 0;
  const end = points.length - 1;

  for (let i = 1; i < end; i++) {
    const dist = perpendicularDist(points[i], points[0], points[end]);
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpRecursive(points.slice(0, index + 1), epsilon);
    const right = rdpRecursive(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }

  return [points[0], points[end]];
}

export function simplifyFlatPoints(flatPts, epsilon = 1.5) {
  if (!Array.isArray(flatPts) || flatPts.length < 2) return [];
  if (flatPts.length <= 4) {
    return flatPts.map((n) => Math.round(n));
  }

  const pairs = [];
  for (let i = 0; i + 1 < flatPts.length; i += 2) {
    pairs.push([flatPts[i], flatPts[i + 1]]);
  }

  const simplified = rdpRecursive(pairs, epsilon);
  const result = [];
  for (const [x, y] of simplified) {
    result.push(Math.round(x), Math.round(y));
  }
  return result;
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);

  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function hitTestStroke(flatPts, px, py, radius = 14) {
  if (!Array.isArray(flatPts) || flatPts.length < 2) return false;
  if (flatPts.length === 2) {
    return Math.hypot(px - flatPts[0], py - flatPts[1]) <= radius;
  }

  for (let i = 0; i + 3 < flatPts.length; i += 2) {
    const dist = pointToSegmentDist(
      px,
      py,
      flatPts[i],
      flatPts[i + 1],
      flatPts[i + 2],
      flatPts[i + 3]
    );
    if (dist <= radius) return true;
  }
  return false;
}
