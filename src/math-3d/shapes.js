export const SHAPE_META = {
  cube: {
    label: 'Kubus',
    defaultDims: { s: 5 },
    fields: [{ key: 's', label: 'Sisi (s)' }]
  },
  cuboid: {
    label: 'Balok',
    defaultDims: { p: 8, l: 4, t: 5 },
    fields: [
      { key: 'p', label: 'Panjang (p)' },
      { key: 'l', label: 'Lebar (l)' },
      { key: 't', label: 'Tinggi (t)' }
    ]
  },
  pyramid: {
    label: 'Limas Segiempat',
    defaultDims: { p: 6, l: 6, t: 8 },
    fields: [
      { key: 'p', label: 'Panjang Alas (p)' },
      { key: 'l', label: 'Lebar Alas (l)' },
      { key: 't', label: 'Tinggi (t)' }
    ]
  },
  prism: {
    label: 'Prisma Segitiga',
    defaultDims: { a: 4, tAlas: 3, tPrisma: 8 },
    fields: [
      { key: 'a', label: 'Alas Segitiga (a)' },
      { key: 'tAlas', label: 'Tinggi Alas' },
      { key: 'tPrisma', label: 'Tinggi Prisma' }
    ]
  },
  cylinder: {
    label: 'Tabung',
    defaultDims: { r: 3.5, t: 8 },
    fields: [
      { key: 'r', label: 'Jari-jari (r)' },
      { key: 't', label: 'Tinggi (t)' }
    ]
  },
  cone: {
    label: 'Kerucut',
    defaultDims: { r: 3.5, t: 7 },
    fields: [
      { key: 'r', label: 'Jari-jari (r)' },
      { key: 't', label: 'Tinggi (t)' }
    ]
  },
  sphere: {
    label: 'Bola',
    defaultDims: { r: 5 },
    fields: [{ key: 'r', label: 'Jari-jari (r)' }]
  }
};

export function buildShapeGeometry(shape, dims = {}) {
  switch (shape) {
    case 'cuboid':
      return buildBox(dims.p || 8, dims.t || 5, dims.l || 4, false);
    case 'pyramid':
      return buildPyramid(dims.p || 6, dims.l || 6, dims.t || 8);
    case 'prism':
      return buildPrism(dims.a || 4, dims.tAlas || 3, dims.tPrisma || 8);
    case 'cylinder':
      return buildCylinder(dims.r || 3.5, dims.t || 8);
    case 'cone':
      return buildCone(dims.r || 3.5, dims.t || 7);
    case 'sphere':
      return buildSphere(dims.r || 5);
    case 'cube':
    default: {
      const s = dims.s || 5;
      return buildBox(s, s, s, true);
    }
  }
}

function buildBox(w, h, d, isCube) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  const vertices = [
    [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd],
    [-hw, hh, -hd], [hw, hh, -hd], [hw, hh, hd], [-hw, hh, hd]
  ];

  const faces = [
    { idx: [0, 1, 2, 3], stroke: true },
    { idx: [4, 5, 6, 7], stroke: true },
    { idx: [0, 1, 5, 4], stroke: true },
    { idx: [2, 3, 7, 6], stroke: true },
    { idx: [1, 2, 6, 5], stroke: true },
    { idx: [3, 0, 4, 7], stroke: true }
  ];

  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];

  const faceDiagVal = Math.hypot(w, d);
  const spaceDiagVal = Math.sqrt(w * w + h * h + d * d);

  return {
    vertices,
    faces,
    edges,
    faceDiag: { line: [0, 2], value: faceDiagVal, label: 'Diagonal Bidang' },
    spaceDiag: { line: [0, 6], value: spaceDiagVal, label: 'Diagonal Ruang' },
    labels: isCube
      ? [{ pos: [0, -hh, hd], text: `s=${w}` }]
      : [
          { pos: [0, -hh, hd], text: `p=${w}` },
          { pos: [hw, -hh, 0], text: `l=${d}` },
          { pos: [hw, 0, hd], text: `t=${h}` }
        ],
    metrics: {
      volume: w * h * d,
      area: 2 * (w * d + w * h + d * h)
    }
  };
}

function buildPyramid(p, l, t) {
  const hp = p / 2;
  const hl = l / 2;
  const hh = t / 2;

  const vertices = [
    [-hp, -hh, -hl], [hp, -hh, -hl], [hp, -hh, hl], [-hp, -hh, hl],
    [0, hh, 0], [0, -hh, 0]
  ];

  const faces = [
    { idx: [0, 1, 2, 3], stroke: true },
    { idx: [0, 1, 4], stroke: true },
    { idx: [1, 2, 4], stroke: true },
    { idx: [2, 3, 4], stroke: true },
    { idx: [3, 0, 4], stroke: true }
  ];

  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [0, 4], [1, 4], [2, 4], [3, 4]
  ];

  const tp = Math.hypot(t, hl);
  const tl = Math.hypot(t, hp);

  return {
    vertices,
    faces,
    edges,
    faceDiag: { line: [0, 2], value: Math.hypot(p, l), label: 'Diagonal Alas' },
    spaceDiag: { line: [5, 4], value: t, label: 'Tinggi Limas' },
    labels: [
      { pos: [0, -hh, hl], text: `p=${p}` },
      { pos: [hp, -hh, 0], text: `l=${l}` },
      { pos: [0, 0, 0], text: `t=${t}` }
    ],
    metrics: {
      volume: (1 / 3) * p * l * t,
      area: p * l + p * tp + l * tl
    }
  };
}

function buildPrism(a, tAlas, tPrisma) {
  const ha = a / 2;
  const hta = tAlas / 2;
  const htp = tPrisma / 2;

  const vertices = [
    [-ha, -htp, hta], [ha, -htp, hta], [0, -htp, -hta],
    [-ha, htp, hta], [ha, htp, hta], [0, htp, -hta]
  ];

  const faces = [
    { idx: [0, 1, 2], stroke: true },
    { idx: [3, 4, 5], stroke: true },
    { idx: [0, 1, 4, 3], stroke: true },
    { idx: [1, 2, 5, 4], stroke: true },
    { idx: [2, 0, 3, 5], stroke: true }
  ];

  const edges = [
    [0, 1], [1, 2], [2, 0],
    [3, 4], [4, 5], [5, 3],
    [0, 3], [1, 4], [2, 5]
  ];

  const luasAlas = 0.5 * a * tAlas;
  const sisiMiring = Math.hypot(ha, tAlas);

  return {
    vertices,
    faces,
    edges,
    faceDiag: null,
    spaceDiag: null,
    labels: [
      { pos: [0, -htp, hta], text: `a=${a}` },
      { pos: [ha, 0, hta], text: `t=${tPrisma}` }
    ],
    metrics: {
      volume: luasAlas * tPrisma,
      area: 2 * luasAlas + (a + 2 * sisiMiring) * tPrisma
    }
  };
}

function buildCylinder(r, t) {
  const segs = 28;
  const hh = t / 2;
  const vertices = [];
  const topIdx = [];
  const botIdx = [];
  const edges = [];

  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    vertices.push([x, -hh, z]);
    vertices.push([x, hh, z]);
    botIdx.push(i * 2);
    topIdx.push(i * 2 + 1);
    const next = (i + 1) % segs;
    edges.push([i * 2, next * 2]);
    edges.push([i * 2 + 1, next * 2 + 1]);
  }

  const faces = [
    { idx: botIdx, stroke: true },
    { idx: topIdx, stroke: true }
  ];
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    faces.push({
      idx: [i * 2, next * 2, next * 2 + 1, i * 2 + 1],
      stroke: false
    });
  }

  const centerBot = vertices.length;
  vertices.push([0, -hh, 0]);

  return {
    vertices,
    faces,
    edges,
    faceDiag: { line: [centerBot, 0], value: r, label: 'Jari-jari (r)' },
    spaceDiag: { line: [0, 1], value: t, label: 'Tinggi (t)' },
    labels: [
      { pos: [r / 2, -hh, 0], text: `r=${r}` },
      { pos: [r, 0, 0], text: `t=${t}` }
    ],
    metrics: {
      volume: Math.PI * r * r * t,
      area: 2 * Math.PI * r * (r + t)
    }
  };
}

function buildCone(r, t) {
  const segs = 28;
  const hh = t / 2;
  const vertices = [];
  const botIdx = [];
  const edges = [];

  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    vertices.push([Math.cos(ang) * r, -hh, Math.sin(ang) * r]);
    botIdx.push(i);
    edges.push([i, (i + 1) % segs]);
  }

  const apexIdx = vertices.length;
  vertices.push([0, hh, 0]);
  const centerIdx = vertices.length;
  vertices.push([0, -hh, 0]);

  const faces = [{ idx: botIdx, stroke: true }];
  for (let i = 0; i < segs; i++) {
    faces.push({ idx: [i, (i + 1) % segs, apexIdx], stroke: false });
  }

  const sPelukis = Math.hypot(r, t);

  return {
    vertices,
    faces,
    edges,
    faceDiag: { line: [centerIdx, 0], value: r, label: 'Jari-jari (r)' },
    spaceDiag: { line: [centerIdx, apexIdx], value: t, label: 'Tinggi (t)' },
    labels: [
      { pos: [r / 2, -hh, 0], text: `r=${r}` },
      { pos: [0, 0, 0], text: `t=${t}` }
    ],
    metrics: {
      volume: (1 / 3) * Math.PI * r * r * t,
      area: Math.PI * r * (r + sPelukis)
    }
  };
}

function buildSphere(r) {
  const stacks = 12;
  const slices = 20;
  const vertices = [];
  const faces = [];
  const edges = [];

  for (let i = 0; i <= stacks; i++) {
    const phi = (i / stacks) * Math.PI;
    const y = Math.cos(phi) * r;
    const ringR = Math.sin(phi) * r;
    for (let j = 0; j < slices; j++) {
      const theta = (j / slices) * Math.PI * 2;
      vertices.push([Math.cos(theta) * ringR, y, Math.sin(theta) * ringR]);
    }
  }

  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < slices; j++) {
      const nextJ = (j + 1) % slices;
      const a = i * slices + j;
      const b = i * slices + nextJ;
      const c = (i + 1) * slices + nextJ;
      const d = (i + 1) * slices + j;
      faces.push({ idx: [a, b, c, d], stroke: false });
    }
  }

  const eqStart = vertices.length;
  for (let j = 0; j < slices; j++) {
    const ang = (j / slices) * Math.PI * 2;
    vertices.push([Math.cos(ang) * r, 0, Math.sin(ang) * r]);
    edges.push([eqStart + j, eqStart + ((j + 1) % slices)]);
  }

  const centerIdx = vertices.length;
  vertices.push([0, 0, 0]);

  return {
    vertices,
    faces,
    edges,
    faceDiag: { line: [centerIdx, eqStart], value: r, label: 'Jari-jari (r)' },
    spaceDiag: null,
    labels: [{ pos: [r / 2, 0, 0], text: `r=${r}` }],
    metrics: {
      volume: (4 / 3) * Math.PI * r * r * r,
      area: 4 * Math.PI * r * r
    }
  };
}
