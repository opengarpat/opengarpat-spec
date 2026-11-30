// OpenGarPat geometry helpers — no dependencies.
// Turns a piece into measurable geometry for one size: the outline as a
// polyline, positions of notches, internal marks and segment ends.
'use strict';

const CURVE_STEPS = 200; // samples per Bézier curve; chord error far below 0.01 mm for garment-sized curves

function sizeSetOf(doc, piece) {
  return (doc.sizeSets || []).find(s => s.id === piece.sizeSet) || { sizes: [], base: null };
}

// node position and handles in one size
function nodeAt(n, size) {
  const g = (n.grade && n.grade[size]) || [0, 0];
  const gh = (n.gradeHandles && n.gradeHandles[size]) || {};
  return { x: n.x + g[0], y: n.y + g[1], in: gh.in || n.in || null, out: gh.out || n.out || null };
}

// Flattens a path. Returns { pts: [{x, y}], start: [index in pts of each node], closed, len: cumulative length at each pt, total }
function flatten(nodes, size, closed) {
  const N = nodes.map(n => nodeAt(n, size));
  const pts = [], start = [];
  const count = closed ? N.length : N.length - 1;
  for (let i = 0; i < count; i++) {
    const A = N[i], B = N[(i + 1) % N.length];
    start.push(pts.length);
    pts.push({ x: A.x, y: A.y });
    if (A.out || B.in) {
      const c1 = { x: A.x + (A.out ? A.out[0] : 0), y: A.y + (A.out ? A.out[1] : 0) };
      const c2 = { x: B.x + (B.in ? B.in[0] : 0), y: B.y + (B.in ? B.in[1] : 0) };
      for (let k = 1; k < CURVE_STEPS; k++) {
        const t = k / CURVE_STEPS, u = 1 - t;
        pts.push({
          x: u * u * u * A.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * B.x,
          y: u * u * u * A.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * B.y,
        });
      }
    }
  }
  if (!closed) { start.push(pts.length); pts.push({ x: N[N.length - 1].x, y: N[N.length - 1].y }); }
  const len = [0];
  const segs = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < segs; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; len.push(len[i] + Math.hypot(q.x - p.x, q.y - p.y)); }
  return { pts, start, closed, len, total: len[len.length - 1] };
}

// arc length of a closed path from node index a forward to node index b (a === b gives 0)
function lengthForward(flat, a, b) {
  const la = flat.len[flat.start[a]], lb = flat.len[flat.start[b]];
  return ((lb - la) % flat.total + flat.total) % flat.total;
}

// point at arc length s (any real number, wraps) on a closed path
function pointAtLength(flat, s) {
  const T = flat.total; if (!(T > 0)) return { ...flat.pts[0] };
  s = ((s % T) + T) % T;
  let lo = 0, hi = flat.len.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (flat.len[m] <= s) lo = m; else hi = m; }
  const p = flat.pts[lo], q = flat.pts[(lo + 1) % flat.pts.length];
  const d = flat.len[lo + 1] - flat.len[lo]; const t = d > 0 ? (s - flat.len[lo]) / d : 0;
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
}

function distPointSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; const L = dx * dx + dy * dy;
  let t = L > 0 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

// distance from a point to a flattened path, and the index of the nearest polyline piece
function nearestOnPath(flat, p) {
  let best = Infinity, at = 0;
  const n = flat.closed ? flat.pts.length : flat.pts.length - 1;
  for (let i = 0; i < n; i++) { const d = distPointSeg(p, flat.pts[i], flat.pts[(i + 1) % flat.pts.length]); if (d < best) { best = d; at = i; } }
  return { dist: best, index: at };
}

// largest distance between two paths (each point of one to the other path, both ways)
function pathDeviation(A, B, shiftB) {
  const sx = shiftB ? shiftB.x : 0, sy = shiftB ? shiftB.y : 0;
  const Bs = { ...B, pts: B.pts.map(p => ({ x: p.x + sx, y: p.y + sy })) };
  let max = 0;
  for (const p of A.pts) max = Math.max(max, nearestOnPath(Bs, p).dist);
  for (const p of Bs.pts) max = Math.max(max, nearestOnPath(A, p).dist);
  return max;
}

function signedArea(flat) {
  let a = 0; const P = flat.pts;
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}

function centroid(flat) {
  let a = 0, cx = 0, cy = 0; const P = flat.pts;
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; const w = p.x * q.y - q.x * p.y; a += w; cx += (p.x + q.x) * w; cy += (p.y + q.y) * w; }
  if (Math.abs(a) < 1e-12) return { x: P[0].x, y: P[0].y };
  return { x: cx / (3 * a), y: cy / (3 * a) };
}

// position of a notch on the outline in one size
function notchPoint(piece, notch, size, base, flatOf) {
  const nodes = piece.outline.nodes; const idx = id => nodes.findIndex(n => n.id === id);
  const at = notch.at; const i = idx(at.node); const flat = flatOf(size);
  let d = at.distance;
  if (at.mode === 'perSize' && at.distances && at.distances[size] != null) d = at.distances[size];
  if (at.mode === 'proportional') {
    const j = idx(at.toNode); const fb = flatOf(base);
    const fwd = at.distance >= 0;
    const lenBase = fwd ? lengthForward(fb, i, j) : lengthForward(fb, j, i);
    const lenSize = fwd ? lengthForward(flat, i, j) : lengthForward(flat, j, i);
    d = lenBase > 0 ? at.distance / lenBase * lenSize : at.distance;
  }
  return pointAtLength(flat, flat.len[flat.start[i]] + d);
}

// segments of a piece with defaults applied; a piece without segments is one seam around the whole outline
function segmentsOf(piece) {
  const def = (piece.seamAllowance && piece.seamAllowance.default) || 0;
  const nodes = piece.outline.nodes;
  const list = piece.segments && piece.segments.length ? piece.segments : [{ id: '(whole outline)', from: nodes[0].id, to: nodes[0].id }];
  return list.map(g => {
    const kind = g.kind || 'seam';
    return {
      id: g.id, from: g.from, to: g.to, kind,
      allowance: (kind === 'fold' || kind === 'raw') ? 0 : (g.allowance != null ? g.allowance : def),
      folds: kind === 'hem' ? (g.folds || 1) : 1,
      corner: g.corner || 'sharp',
    };
  });
}

// which segment owns each node interval of the outline (interval i runs from node i to node i+1)
function segmentOfInterval(piece) {
  const nodes = piece.outline.nodes, N = nodes.length; const idx = id => nodes.findIndex(n => n.id === id);
  const owner = new Array(N).fill(null);
  for (const g of segmentsOf(piece)) {
    const a = idx(g.from), b = idx(g.to); if (a < 0 || b < 0) continue;
    const count = ((b - a + N) % N) || N;
    for (let k = 0; k < count; k++) owner[(a + k) % N] = g;
  }
  return owner;
}

// node interval that contains polyline piece `index` of a flattened path
function intervalOfIndex(flat, index) {
  let i = 0; while (i + 1 < flat.start.length && flat.start[i + 1] <= index) i++;
  return i;
}

module.exports = { sizeSetOf, nodeAt, flatten, lengthForward, pointAtLength, nearestOnPath, pathDeviation, signedArea, centroid, notchPoint, segmentsOf, segmentOfInterval, intervalOfIndex };
