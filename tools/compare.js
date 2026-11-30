#!/usr/bin/env node
// OpenGarPat comparator — no dependencies.
// Compares a candidate file (for example the output of a converter) with a
// reference file and reports every difference, with the deviation in mm.
//
// Usage: node tools/compare.js reference.ogp candidate.ogp [--tol 0.01] [--json]
// Exit code: 0 = equivalent, 1 = differences found, 2 = a file is not valid.
//
// What "equivalent" means:
// - pieces are matched by name; ids of pieces, nodes, notches and marks are free;
// - each piece may sit anywhere (pieces have their own coordinate system): the
//   candidate is shifted so the base-size outlines share the same centroid.
//   Rotation and mirroring are NOT forgiven;
// - the outline is compared as a shape, in every size, so the number of nodes,
//   the starting node, the direction (clockwise or not) and the kind of curve do not matter;
// - notches, internal marks, segments and seams are compared by where they are.
'use strict';
const fs = require('fs');
const path = require('path');
const { validate } = require('./validate.js');
const G = require('./lib/geometry.js');

function compare(ref, cand, tol) {
  const out = []; // { piece, item, ok, detail, dev }
  const add = (piece, item, ok, detail, dev) => out.push({ piece, item, ok: !!ok, detail: detail || '', dev: dev == null ? null : dev });
  const eq = (piece, item, a, b) => add(piece, item, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) === JSON.stringify(b) ? '' : 'reference ' + JSON.stringify(a) + ', candidate ' + JSON.stringify(b));
  const near = (piece, item, a, b) => { const d = Math.abs(a - b); add(piece, item, d <= tol, d <= tol ? '' : 'reference ' + a + ', candidate ' + b, d); };
  const nearPt = (piece, item, p, q) => { const d = Math.hypot(p.x - q.x, p.y - q.y); add(piece, item, d <= tol, d <= tol ? '' : 'off by ' + d.toFixed(3) + ' mm', d); };

  eq('(file)', 'style name', ref.style && ref.style.name, cand.style && cand.style.name);

  const names = d => (d.pieces || []).map(p => p.name);
  const ctx = {}; // per piece name: data needed by the seam check
  for (const name of names(cand)) if (!names(ref).includes(name)) add(name, 'piece', false, 'not in the reference');
  for (const rp of ref.pieces || []) {
    const P = rp.name;
    const cps = (cand.pieces || []).filter(p => p.name === P);
    if (cps.length !== 1) { add(P, 'piece', false, cps.length ? 'more than one piece with this name in the candidate' : 'missing in the candidate'); continue; }
    const cp = cps[0];
    const rs = G.sizeSetOf(ref, rp), cs = G.sizeSetOf(cand, cp);
    eq(P, 'sizes', rs.sizes, cs.sizes);
    eq(P, 'base size', rs.base, cs.base);
    eq(P, 'quantity', rp.quantity || 1, cp.quantity || 1);
    eq(P, 'pair', !!rp.pair, !!cp.pair);
    eq(P, 'flipAllowed', !!rp.flipAllowed, !!cp.flipAllowed);
    eq(P, 'rotations', (rp.rotations || [0]).slice().sort((a, b) => a - b), (cp.rotations || [0]).slice().sort((a, b) => a - b));
    eq(P, 'outlineIs', rp.outlineIs || 'sewLine', cp.outlineIs || 'sewLine');
    const matName = (d, p) => { const m = (d.materials || []).find(x => x.id === p.material); return m ? m.name : null; };
    eq(P, 'material', matName(ref, rp), matName(cand, cp));

    const cache = (piece) => { const m = {}; return s => m[s] || (m[s] = G.flatten(piece.outline.nodes, s, true)); };
    const rFlat = cache(rp), cFlat = cache(cp);
    const rc = G.centroid(rFlat(rs.base)), cc = G.centroid(cFlat(cs.base));
    const shift = { x: rc.x - cc.x, y: rc.y - cc.y }; // added to candidate coordinates
    const mv = p => ({ x: p.x + shift.x, y: p.y + shift.y });
    ctx[P] = { rp, cp, rs, cs, rFlat, cFlat, mv };
    // outline, every size of the reference
    for (const s of rs.sizes) {
      if (!cs.sizes.includes(s)) { add(P, 'outline size ' + s, false, 'size missing in the candidate'); continue; }
      const dev = G.pathDeviation(rFlat(s), cFlat(s), shift);
      add(P, 'outline size ' + s, dev <= tol, dev <= tol ? '' : 'largest distance between outlines ' + dev.toFixed(3) + ' mm', dev);
    }
    const sizes = rs.sizes.filter(s => cs.sizes.includes(s));

    // grain
    if (!!rp.grain !== !!cp.grain) add(P, 'grain', false, rp.grain ? 'missing in the candidate' : 'not in the reference');
    else if (rp.grain) {
      nearPt(P, 'grain from', { x: rp.grain.from[0], y: rp.grain.from[1] }, mv({ x: cp.grain.from[0], y: cp.grain.from[1] }));
      nearPt(P, 'grain to', { x: rp.grain.to[0], y: rp.grain.to[1] }, mv({ x: cp.grain.to[0], y: cp.grain.to[1] }));
    }

    // notches: paired by position in the base size
    const rn = rp.notches || [], cn = (cp.notches || []).slice();
    if (rn.length !== cn.length) add(P, 'notch count', false, 'reference ' + rn.length + ', candidate ' + cn.length);
    for (const n of rn) {
      const label = 'notch ' + n.id;
      if (!cn.length) { add(P, label, false, 'missing in the candidate'); continue; }
      const pb = G.notchPoint(rp, n, rs.base, rs.base, rFlat);
      let bi = 0, bd = Infinity;
      cn.forEach((c, i) => { const q = mv(G.notchPoint(cp, c, cs.base, cs.base, cFlat)); const d = Math.hypot(q.x - pb.x, q.y - pb.y); if (d < bd) { bd = d; bi = i; } });
      const c = cn.splice(bi, 1)[0];
      for (const s of sizes) nearPt(P, label + ' position size ' + s, G.notchPoint(rp, n, s, rs.base, rFlat), mv(G.notchPoint(cp, c, s, cs.base, cFlat)));
      eq(P, label + ' shape', n.shape || 'slit', c.shape || 'slit');
      near(P, label + ' depth', n.depth != null ? n.depth : 5, c.depth != null ? c.depth : 5);
      near(P, label + ' width', n.width || 0, c.width || 0);
      near(P, label + ' angle', n.angle || 0, c.angle || 0);
    }

    // internal marks: paired by type and position in the base size
    const anchor = m => m.nodes ? { x: m.nodes[0].x, y: m.nodes[0].y } : m.from ? { x: m.from[0], y: m.from[1] } : { x: m.x, y: m.y };
    const ri = rp.internals || [], ci = (cp.internals || []).slice();
    if (ri.length !== ci.length) add(P, 'internal mark count', false, 'reference ' + ri.length + ', candidate ' + ci.length);
    for (const m of ri) {
      const label = m.type + ' ' + m.id;
      const same = ci.filter(c => c.type === m.type);
      if (!same.length) { add(P, label, false, 'missing in the candidate'); continue; }
      const a = anchor(m); let best = same[0], bd = Infinity;
      for (const c of same) { const q = mv(anchor(c)); const d = Math.hypot(q.x - a.x, q.y - a.y); if (d < bd) { bd = d; best = c; } }
      const c = best; ci.splice(ci.indexOf(c), 1);
      if (m.nodes) {
        eq(P, label + ' purpose', m.purpose || 'mark', c.purpose || 'mark');
        eq(P, label + ' closed', !!m.closed, !!c.closed);
        eq(P, label + ' lineStyle', m.lineStyle || 'solid', c.lineStyle || 'solid');
        for (const s of sizes) {
          const dev = G.pathDeviation(G.flatten(m.nodes, s, !!m.closed), G.flatten(c.nodes, s, !!c.closed), shift);
          add(P, label + ' shape size ' + s, dev <= tol, dev <= tol ? '' : 'largest distance ' + dev.toFixed(3) + ' mm', dev);
        }
      } else if (m.type === 'fold') {
        nearPt(P, label + ' from', { x: m.from[0], y: m.from[1] }, mv({ x: c.from[0], y: c.from[1] }));
        nearPt(P, label + ' to', { x: m.to[0], y: m.to[1] }, mv({ x: c.to[0], y: c.to[1] }));
        eq(P, label + ' lineStyle', m.lineStyle || 'solid', c.lineStyle || 'solid');
      } else {
        for (const s of sizes) {
          const g1 = (m.grade && m.grade[s]) || [0, 0], g2 = (c.grade && c.grade[s]) || [0, 0];
          nearPt(P, label + ' position size ' + s, { x: m.x + g1[0], y: m.y + g1[1] }, mv({ x: c.x + g2[0], y: c.y + g2[1] }));
        }
        for (const k of ['diameter', 'length', 'height', 'angle']) if (m[k] != null || c[k] != null) near(P, label + ' ' + k, m[k] || 0, c[k] || 0);
        if (m.type === 'text') eq(P, label + ' text', m.text, c.text);
      }
    }

    // segments: at the middle of each reference segment, the candidate must have the same kind of edge;
    // at the end of each reference segment, the same corner
    const rNodes = rp.outline.nodes; const rIdx = id => rNodes.findIndex(n => n.id === id);
    const cOwner = G.segmentOfInterval(cp); const rB = rFlat(rs.base), cB = cFlat(cs.base);
    const cShifted = { ...cB, pts: cB.pts.map(mv) };
    const candSegAt = p => { const hit = G.nearestOnPath(cShifted, p); return cOwner[G.intervalOfIndex(cB, hit.index)]; };
    const cNodes = cp.outline.nodes; const cSegs = G.segmentsOf(cp);
    for (const g of G.segmentsOf(rp)) {
      const label = 'segment ' + g.id;
      const a = rIdx(g.from), b = rIdx(g.to);
      const len = G.lengthForward(rB, a, b) || rB.total;
      const mid = G.pointAtLength(rB, rB.len[rB.start[a]] + len / 2);
      const c = candSegAt(mid);
      if (!c) { add(P, label, false, 'no segment at this place in the candidate'); continue; }
      eq(P, label + ' kind', g.kind, c.kind);
      near(P, label + ' allowance', g.allowance, c.allowance);
      eq(P, label + ' folds', g.folds, c.folds);
      // corners: compared at the same place — the candidate may run the other way, so its start may be our end
      const ptOf = (id) => { const n = cNodes.find(k => k.id === id); return n ? mv(G.nodeAt(n, cs.base)) : null; };
      const cs0 = ptOf(c.from), ce0 = ptOf(c.to);
      const here = { start: { x: rB.pts[rB.start[a]].x, y: rB.pts[rB.start[a]].y }, end: { x: rB.pts[rB.start[b]].x, y: rB.pts[rB.start[b]].y } };
      const near2 = (p, q) => p && q && Math.hypot(p.x - q.x, p.y - q.y) <= Math.max(tol, 0.01);
      for (const side of ['start', 'end']) {
        const mine = side === 'start' ? g.cornerStart : g.cornerEnd; let theirs = null;
        if (a === b) theirs = side === 'start' ? c.cornerStart : c.cornerEnd;
        else if (near2(cs0, here[side])) theirs = c.cornerStart; else if (near2(ce0, here[side])) theirs = c.cornerEnd;
        if (theirs == null) add(P, label + ' ' + side, false, 'the candidate segment does not start or end at this point');
        else eq(P, label + ' corner at its ' + side, mine, theirs);
      }
    }
  }

  // seams: each side becomes (piece name, start point, end point); sides a/b may be swapped
  const sideOf = (doc, q, isRef) => {
    const piece = (doc.pieces || []).find(p => p.id === q.piece); if (!piece) return null;
    const c = ctx[piece.name]; if (!c) return null;
    let from = q.from, to = q.to;
    if (q.segment != null) { const g = (piece.segments || []).find(x => x.id === q.segment); if (!g) return null; from = g.from; to = g.to; }
    const nodes = piece.outline.nodes; const base = isRef ? c.rs.base : c.cs.base;
    const pt = id => { const n = nodes.find(k => k.id === id); if (!n) return null; const p = G.nodeAt(n, base); return isRef ? { x: p.x, y: p.y } : c.mv(p); };
    let a = pt(from), b = pt(to); if (!a || !b) return null;
    if (q.reversed) { const t = a; a = b; b = t; }
    return { name: piece.name, a, b };
  };
  const sameSide = (s, t) => s && t && s.name === t.name && Math.hypot(s.a.x - t.a.x, s.a.y - t.a.y) <= tol && Math.hypot(s.b.x - t.b.x, s.b.y - t.b.y) <= tol;
  const rSeams = ref.seams || [], cSeams = (cand.seams || []).map(s => ({ s, a: sideOf(cand, s.a, false), b: sideOf(cand, s.b, false) }));
  if (rSeams.length !== cSeams.length) add('(file)', 'seam count', false, 'reference ' + rSeams.length + ', candidate ' + cSeams.length);
  for (const s of rSeams) {
    const a = sideOf(ref, s.a, true), b = sideOf(ref, s.b, true);
    const k = cSeams.findIndex(c => (sameSide(a, c.a) && sameSide(b, c.b)) || (sameSide(a, c.b) && sameSide(b, c.a)));
    if (k < 0) { add('(file)', 'seam ' + s.id, false, 'no seam joining the same two stretches in the candidate'); continue; }
    const c = cSeams.splice(k, 1)[0];
    add('(file)', 'seam ' + s.id, true);
    eq('(file)', 'seam ' + s.id + ' type', s.type || '', c.s.type || '');
  }
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const ti = args.indexOf('--tol'); const tol = ti >= 0 ? parseFloat(args[ti + 1]) : 0.01;
  const files = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1));
  if (files.length !== 2 || !(tol >= 0)) { console.error('usage: node tools/compare.js reference.ogp candidate.ogp [--tol 0.01] [--json]'); process.exit(2); }
  for (const f of files) {
    const v = validate(f);
    if (v.errs.length) { console.log('NOT VALID ' + f); v.errs.forEach(e => console.log('   error: ' + e)); console.log('Run tools/validate.js and fix the file before comparing.'); process.exit(2); }
  }
  const ref = JSON.parse(fs.readFileSync(files[0], 'utf8')), cand = JSON.parse(fs.readFileSync(files[1], 'utf8'));
  const res = compare(ref, cand, tol);
  const bad = res.filter(r => !r.ok);
  if (json) console.log(JSON.stringify({ reference: files[0], candidate: files[1], tolerance: tol, checks: res.length, differences: bad }, null, 2));
  else {
    console.log('reference: ' + path.basename(files[0]) + '   candidate: ' + path.basename(files[1]) + '   tolerance: ' + tol + ' mm');
    for (const r of bad) console.log('  DIFF  ' + r.piece + ' — ' + r.item + (r.detail ? ': ' + r.detail : ''));
    const worst = res.reduce((m, r) => (r.dev != null && r.dev > m ? r.dev : m), 0);
    console.log((bad.length ? 'DIFFERENT' : 'EQUIVALENT') + ': ' + (res.length - bad.length) + ' of ' + res.length + ' checks passed; largest deviation ' + worst.toFixed(3) + ' mm');
  }
  process.exit(bad.length ? 1 : 0);
}

module.exports = { compare };
