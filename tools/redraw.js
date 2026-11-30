#!/usr/bin/env node
// OpenGarPat redraw kit — no dependencies.
// For each reference file writes, in conformance/redraw/:
//   NN-name.plt  the outline of every piece in the base size, as a plotter file (HPGL, 40 units per mm)
//   NN-name.svg  a picture with the point numbers, notches and marks, all sizes nested
// and one README.md with the instructions to redraw each file in another program.
// Everything is derived from the .ogp files, so run it again whenever an example changes:
//   node tools/redraw.js
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./lib/geometry.js');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'examples');
const OUT = path.join(ROOT, 'conformance', 'redraw');
const UNITS = 40;   // plotter units per millimetre
const GAP = 50;     // mm between pieces in the plotter file

const r = v => { const s = (Math.round(v * 1000) / 1000).toString(); return s === '-0' ? '0' : s; };
const pt = (x, y) => `(${r(x)}, ${r(y)})`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function pieceInfo(doc, piece) {
  const set = G.sizeSetOf(doc, piece);
  const cache = {};
  const flatOf = size => cache[size] || (cache[size] = G.flatten(piece.outline.nodes, size, true));
  return { set, base: set.base, sizes: set.sizes, others: set.sizes.filter(s => s !== set.base), flatOf };
}

function bbox(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of points) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1 };
}

// ---------- plotter file ----------
function plt(doc) {
  const out = ['IN;', 'SP1;'];
  let left = 0;
  const placed = [];
  for (const piece of doc.pieces) {
    const info = pieceInfo(doc, piece);
    const flat = info.flatOf(info.base);
    const b = bbox(flat.pts);
    const dx = left - b.x0, dy = -b.y0;
    const u = flat.pts.concat([flat.pts[0]]).map(p => `${Math.round((p.x + dx) * UNITS)},${Math.round((p.y + dy) * UNITS)}`);
    out.push(`PU${u[0]};`, `PD${u.slice(1).join(',')};`, 'PU;');
    placed.push({ name: piece.name, dx, dy });
    left += (b.x1 - b.x0) + GAP;
  }
  out.push('SP0;');
  return { text: out.join('\n') + '\n', placed };
}

// ---------- picture ----------
function inward(flat, s) { // unit vector pointing into the piece at arc length s
  const a = G.pointAtLength(flat, s - 0.05), b = G.pointAtLength(flat, s + 0.05);
  const tx = b.x - a.x, ty = b.y - a.y, L = Math.hypot(tx, ty) || 1;
  const sign = G.signedArea(flat) >= 0 ? 1 : -1; // counter-clockwise: the inside is on the left
  return { x: -ty / L * sign, y: tx / L * sign };
}

const DASH = { dashed: '6 3', dotted: '1 3', dashDot: '8 3 1 3' };

function pathOfNodes(nodes, size, closed) {
  const f = G.flatten(nodes, size, closed);
  return f.pts.map((p, i) => `${i ? 'L' : 'M'}${r(p.x)} ${r(-p.y)}`).join('') + (closed ? 'Z' : '');
}

function svg(doc) {
  const parts = []; let left = 0, top = 0, bottom = 0;
  // large styles: scale texts, dots and line weights so they stay readable
  let span = 0;
  for (const piece of doc.pieces) { const info = pieceInfo(doc, piece); const b = bbox([].concat(...info.sizes.map(s => info.flatOf(s).pts))); span += (b.x1 - b.x0) + GAP; }
  const K = Math.max(1, span / 350);
  for (const piece of doc.pieces) {
    const info = pieceInfo(doc, piece);
    const all = [].concat(...info.sizes.map(s => info.flatOf(s).pts));
    const b = bbox(all);
    const dx = left - b.x0 + 20 * K;
    const g = [];
    for (const s of info.others) g.push(`<path d="${pathOfNodes(piece.outline.nodes, s, true)}" fill="none" stroke="#9aa5b1" stroke-width="${r(0.4 * K)}"/>`);
    g.push(`<path d="${pathOfNodes(piece.outline.nodes, info.base, true)}" fill="#f2f6fb" fill-opacity="0.6" stroke="#1f2933" stroke-width="${r(0.9 * K)}"/>`);
    const flat = info.flatOf(info.base);
    const c = G.centroid(flat);
    if (piece.grain) g.push(`<line x1="${r(piece.grain.from[0])}" y1="${r(-piece.grain.from[1])}" x2="${r(piece.grain.to[0])}" y2="${r(-piece.grain.to[1])}" stroke="#627d98" stroke-width="${r(0.5 * K)}" marker-end="url(#arrow)"/>`);
    for (const it of piece.internals || []) {
      const st = `stroke="#0b6bcb" stroke-width="${r(0.6 * K)}" fill="none"` + (DASH[it.lineStyle] ? ` stroke-dasharray="${DASH[it.lineStyle].split(' ').map(v => r(v * K)).join(' ')}"` : '');
      if (it.type === 'button') g.push(`<circle cx="${r(it.x)}" cy="${r(-it.y)}" r="${r(it.diameter / 2)}" ${st}/><path d="M${r(it.x - 2)} ${r(-it.y)}h4M${r(it.x)} ${r(-it.y - 2)}v4" ${st}/>`);
      else if (it.type === 'drill') g.push(`<circle cx="${r(it.x)}" cy="${r(-it.y)}" r="${r((it.diameter || 3) / 2)}" ${st}/><path d="M${r(it.x - 4)} ${r(-it.y)}h8M${r(it.x)} ${r(-it.y - 4)}v8" ${st}/>`);
      else if (it.type === 'buttonhole') {
        const a = (it.angle || 0) * Math.PI / 180, hx = Math.cos(a) * it.length / 2, hy = Math.sin(a) * it.length / 2;
        g.push(`<line x1="${r(it.x - hx)}" y1="${r(-(it.y - hy))}" x2="${r(it.x + hx)}" y2="${r(-(it.y + hy))}" stroke="#0b6bcb" stroke-width="${r(1.4 * K)}"/>`);
      } else if (it.type === 'line') g.push(`<path d="${pathOfNodes(it.nodes, info.base, !!it.closed)}" ${st}/>`);
      else if (it.type === 'fold') g.push(`<line x1="${r(it.from[0])}" y1="${r(-it.from[1])}" x2="${r(it.to[0])}" y2="${r(-it.to[1])}" ${st}/>`);
      else if (it.type === 'text') g.push(`<text x="${r(it.x)}" y="${r(-it.y)}" font-size="${r(it.height || 6)}" fill="#0b6bcb"${it.angle ? ` transform="rotate(${r(-it.angle)} ${r(it.x)} ${r(-it.y)})"` : ''}>${esc(it.text)}</text>`);
    }
    for (const k of piece.notches || []) {
      const i = piece.outline.nodes.findIndex(n => n.id === k.at.node);
      const p = G.notchPoint(piece, k, info.base, info.base, info.flatOf);
      const n = inward(flat, flat.len[flat.start[i]] + k.at.distance);
      g.push(`<line x1="${r(p.x)}" y1="${r(-p.y)}" x2="${r(p.x + n.x * 6 * K)}" y2="${r(-(p.y + n.y * 6 * K))}" stroke="#c81e1e" stroke-width="${r(1 * K)}"/>`);
      g.push(`<text x="${r(p.x + n.x * 11 * K)}" y="${r(-(p.y + n.y * 11 * K) + 2 * K)}" font-size="${r(5 * K)}" fill="#c81e1e" text-anchor="middle">${esc(k.id)}</text>`);
    }
    piece.outline.nodes.forEach(nd => {
      const p = G.nodeAt(nd, info.base); const vx = p.x - c.x, vy = p.y - c.y, L = Math.hypot(vx, vy) || 1;
      g.push(`<circle cx="${r(p.x)}" cy="${r(-p.y)}" r="${r(1.4 * K)}" fill="#1f2933"/>`);
      g.push(`<text x="${r(p.x + vx / L * 9 * K)}" y="${r(-(p.y + vy / L * 9 * K) + 2 * K)}" font-size="${r(6 * K)}" fill="#1f2933" text-anchor="middle">${esc(nd.id)}</text>`);
    });
    g.push(`<text x="${r((b.x0 + b.x1) / 2)}" y="${r(-b.y0 + 22 * K)}" font-size="${r(7 * K)}" fill="#1f2933" text-anchor="middle" font-weight="bold">${esc(piece.name)}</text>`);
    parts.push(`<g transform="translate(${r(dx)} 0)">${g.join('')}</g>`);
    left += (b.x1 - b.x0) + 40 * K; top = Math.min(top, -b.y1); bottom = Math.max(bottom, -b.y0);
  }
  const W = left, H = bottom - top + 50 * K; top -= 20 * K; const PX = Math.min(900, Math.round(W * 2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${r(top)} ${r(W)} ${r(H)}" width="${PX}" height="${Math.round(PX * H / W)}" font-family="sans-serif">` +
    `<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#627d98"/></marker></defs>` +
    `<rect x="0" y="${r(top)}" width="${r(W)}" height="${r(H)}" fill="#ffffff"/>${parts.join('')}</svg>\n`;
}

// ---------- instructions ----------
function gradeCells(info, grade) { return info.others.map(s => { const g = (grade && grade[s]) || [0, 0]; return `${r(g[0])}, ${r(g[1])}`; }); }

function sheet(doc, file, placed) {
  const L = [];
  const stem = file.replace(/\.ogp$/, '');
  L.push(`## ${doc.style.name}`, '');
  L.push(`Files: [${stem}.plt](${stem}.plt) (outline) · [../../examples/${file}](../../examples/${file}) (reference)`, '');
  L.push(`![${stem}](${stem}.svg)`, '');
  for (const set of doc.sizeSets) L.push(`- Size set${doc.sizeSets.length > 1 ? ` \`${set.id}\`` : ''}: ${set.sizes.map(s => s === set.base ? `**${s}** (base)` : s).join(', ')}`);
  for (const m of doc.materials || []) L.push(`- Material \`${m.id}\`: ${m.name}`);
  L.push('');
  doc.pieces.forEach((piece, pi) => {
    const info = pieceInfo(doc, piece); const nodes = piece.outline.nodes; const N = nodes.length;
    const flat = info.flatOf(info.base); const graded = info.others.length > 0;
    const facts = [`quantity ${piece.quantity != null ? piece.quantity : 1}`];
    if (piece.pair) facts.push('cut as a mirrored pair');
    if (doc.sizeSets.length > 1) facts.push(`size set \`${piece.sizeSet}\``);
    if (piece.material) facts.push(`material \`${piece.material}\``);
    if (piece.rotations) facts.push(`allowed rotations ${piece.rotations.map(a => a + '°').join(', ')}`);
    if (piece.flipAllowed != null) facts.push(piece.flipAllowed ? 'may be flipped' : 'may not be flipped');
    if (piece.outlineIs) facts.push(piece.outlineIs === 'sewLine' ? 'the outline is the sewing line (the allowance is added outside it)' : `the outline is the ${piece.outlineIs}`);
    if (piece.seamAllowance && piece.seamAllowance.default != null) facts.push(`default allowance ${r(piece.seamAllowance.default)} mm`);
    L.push(`### Piece \`${piece.name}\``, '', `Name it exactly \`${piece.name}\`; ${facts.join('; ')}.`);
    if (placed[pi].dx || placed[pi].dy) L.push(`In the plotter file this piece is moved by ${pt(placed[pi].dx, placed[pi].dy)}; the coordinates below are the piece's own.`);
    if (piece.grain) L.push(`Grain line from ${pt(...piece.grain.from)} to ${pt(...piece.grain.to)}.`);
    L.push('');

    L.push('**Points** (mm, y grows upward' + (graded ? '; grading is the move from the base size' : '') + ')', '');
    L.push(`| Point | x | y | Line to the next point |${info.others.map(s => ` ${s} (dx, dy) |`).join('')}`);
    L.push(`|---|---|---|---|${info.others.map(() => '---|').join('')}`);
    const extra = [];
    nodes.forEach((nd, i) => {
      const nx = nodes[(i + 1) % N]; let how = 'straight';
      if (nd.spline) {
        how = `B-spline of degree ${nd.spline.degree}, control points ${nd.spline.points.map(q => pt(q[0], q[1])).join(' ')}` + (nd.spline.knots ? `, interior knots ${nd.spline.knots.map(r).join(', ')}` : '');
        if (graded) extra.push(nd.spline.grade
          ? `B-spline ${nd.id} → ${nx.id}, move of each control point: ` + info.others.map(s => `${s}: ${(nd.spline.grade[s] || []).map(q => pt(q[0], q[1])).join(' ')}`).join('; ')
          : `B-spline ${nd.id} → ${nx.id}: the control points follow the two end points (same shape, scaled and turned with the chord).`);
      } else if (nd.out || nx.in) {
        how = `curve, control points ${pt(nd.x + (nd.out ? nd.out[0] : 0), nd.y + (nd.out ? nd.out[1] : 0))} and ${pt(nx.x + (nx.in ? nx.in[0] : 0), nx.y + (nx.in ? nx.in[1] : 0))}`;
        for (const s of info.others) {
          const A = G.nodeAt(nd, s), B = G.nodeAt(nx, s);
          if ((nd.gradeHandles && nd.gradeHandles[s]) || (nx.gradeHandles && nx.gradeHandles[s]))
            extra.push(`Curve ${nd.id} → ${nx.id} in size ${s}: control points ${pt(A.x + (A.out ? A.out[0] : 0), A.y + (A.out ? A.out[1] : 0))} and ${pt(B.x + (B.in ? B.in[0] : 0), B.y + (B.in ? B.in[1] : 0))}.`);
        }
      }
      L.push(`| ${nd.id} | ${r(nd.x)} | ${r(nd.y)} | ${how} |${gradeCells(info, nd.grade).map(c => ` ${c} |`).join('')}`);
    });
    L.push('');
    if (extra.length) L.push(...extra.map(e => `- ${e}`), '');
    if (graded && nodes.some(n => n.out || n.in) && !nodes.some(n => n.gradeHandles)) L.push('- The control points keep the same offset from their point in every size.', '');

    if (piece.segments && piece.segments.length) {
      L.push('**Segments of the outline**', '', '| Segment | From → to | Kind | Allowance | Corners |', '|---|---|---|---|---|');
      const full = G.segmentsOf(piece);
      piece.segments.forEach((g, i) => {
        const f = full[i]; const kind = { seam: 'seam', hem: `hem${f.folds > 1 ? `, turned ${f.folds} times` : ''}`, fold: 'fold of the fabric (no allowance)', raw: 'raw edge (no allowance)' }[f.kind];
        const corners = [g.cornerStart && `start: ${g.cornerStart}`, g.cornerEnd && `end: ${g.cornerEnd}`].filter(Boolean).join(', ') || '—';
        L.push(`| ${g.name || g.id} | ${g.from} → ${g.to} | ${kind} | ${f.kind === 'fold' || f.kind === 'raw' ? '—' : r(f.allowance) + ' mm'} | ${corners} |`);
      });
      L.push('');
    }

    if (piece.notches && piece.notches.length) {
      L.push('**Notches**', '');
      for (const k of piece.notches) {
        const i = nodes.findIndex(n => n.id === k.at.node); const d = k.at.distance; const fwd = d >= 0;
        const toward = nodes[(i + (fwd ? 1 : N - 1)) % N].id;
        let rule;
        if (k.at.mode === 'proportional') rule = `proportional: the same fraction of the stretch ${fwd ? k.at.node + ' → ' + k.at.toNode : k.at.toNode + ' → ' + k.at.node} in every size`;
        else if (k.at.mode === 'perSize') rule = `own distance in each size: ${info.sizes.map(s => `${s} ${r(s === info.base || k.at.distances[s] == null ? d : k.at.distances[s])} mm`).join(', ')}`;
        else rule = graded ? 'the same distance in every size' : null;
        const where = info.sizes.map(s => { const p = G.notchPoint(piece, k, s, info.base, info.flatOf); return (graded ? `${s} ` : '') + pt(p.x, p.y); }).join(', ');
        L.push(`- \`${k.id}\`: ${r(Math.abs(d))} mm from point ${k.at.node}, measured along the outline towards ${toward}` + (rule ? `; ${rule}` : '') +
          (k.shape ? `; shape ${k.shape}` : '') + (k.depth != null ? `; depth ${r(k.depth)} mm` : '') + `. Position: ${where}.`);
      }
      L.push('');
    }

    if (piece.internals && piece.internals.length) {
      L.push('**Inside the piece**', '');
      for (const it of piece.internals) {
        const mv = graded && it.grade ? ` Moves with the size: ${info.others.map(s => `${s} ${pt(...((it.grade[s]) || [0, 0]))}`).join(', ')}.` : (graded && it.x != null ? ' Same place in every size.' : '');
        const style = it.lineStyle ? `, drawn ${({ solid: 'solid', dashed: 'dashed', dotted: 'dotted', dashDot: 'dash-dot' })[it.lineStyle]}` : '';
        if (it.type === 'button') L.push(`- Button \`${it.id}\`, ${r(it.diameter)} mm across, centre ${pt(it.x, it.y)}.${mv}`);
        else if (it.type === 'drill') L.push(`- Drill hole \`${it.id}\`${it.diameter != null ? `, ${r(it.diameter)} mm across` : ''}, centre ${pt(it.x, it.y)}.${mv}`);
        else if (it.type === 'buttonhole') L.push(`- Buttonhole \`${it.id}\`, ${r(it.length)} mm long, centre ${pt(it.x, it.y)}, at ${r(it.angle || 0)}° (0° = along x, 90° = along y).${mv}`);
        else if (it.type === 'text') L.push(`- Text \`${it.text}\` at ${pt(it.x, it.y)}${it.height != null ? `, ${r(it.height)} mm high` : ''}${it.angle ? `, at ${r(it.angle)}°` : ''}.${mv}`);
        else if (it.type === 'fold') L.push(`- Fold line \`${it.id}\` from ${pt(...it.from)} to ${pt(...it.to)}${style}.`);
        else if (it.type === 'line') {
          const purpose = { mark: 'marking line', dart: 'dart', sew: 'sewing line' }[it.purpose] || 'line';
          const ns = it.nodes; const steps = [];
          ns.forEach((nd, i) => {
            let s = pt(nd.x, nd.y);
            if (graded && nd.grade) s += ` [${info.others.map(z => `${z} ${pt(...(nd.grade[z] || [0, 0]))}`).join(', ')}]`;
            steps.push(s);
            const nx = ns[(i + 1) % ns.length]; if (i === ns.length - 1 && !it.closed) return;
            if (nd.out || nx.in) steps.push(`curve with control points ${pt(nd.x + (nd.out ? nd.out[0] : 0), nd.y + (nd.out ? nd.out[1] : 0))} and ${pt(nx.x + (nx.in ? nx.in[0] : 0), nx.y + (nx.in ? nx.in[1] : 0))} to`);
            else steps.push('straight to');
          });
          if (it.closed) steps.push('the first point (closed)');
          L.push(`- ${purpose[0].toUpperCase() + purpose.slice(1)} \`${it.id}\`${style}: ${steps.join(' ')}.` + (graded && ns.some(n => n.grade) ? ' Values in brackets: move of that point in each size.' : ''));
        }
      }
      L.push('');
    }
  });

  if (doc.seams && doc.seams.length) {
    L.push('### Seams between pieces', '');
    const name = id => (doc.pieces.find(p => p.id === id) || {}).name || id;
    const side = s => `\`${name(s.piece)}\` ${s.segment ? `segment ${s.segment}` : `${s.from} → ${s.to}`}${s.reversed ? ' (sewn in the opposite direction)' : ''}`;
    for (const s of doc.seams) L.push(`- \`${s.id}\`${s.type ? ` (${s.type})` : ''}: ${side(s.a)} sewn to ${side(s.b)}.`);
    L.push('');
  }
  return L.join('\n');
}

// ---------- main ----------
const INTRO = `# Redraw kit

To build a converter from another program's format you need each reference
file saved **by that program**. This folder helps you redraw them: one sheet
per reference file, with a picture, every value to type, and a plotter file
with the outline.

This file and everything else in this folder is generated from \`examples/\` by
\`node tools/redraw.js\`. Do not edit by hand.

## How to use

1. **Import the plotter file** (\`.plt\`, HPGL, 40 units per millimetre) into
   your program, or type the points of the sheet. The plotter file holds only
   the outline of each piece in the base size.
2. **Check the scale**: the square of file 01 must measure 100 × 100 mm.
3. **Add everything else with your program's own tools**, at the places given
   in the sheet: notches with the notch tool, buttons with the button tool,
   grading in the grading table, allowances per side, and so on. A notch drawn
   as a loose line is not a notch: the converter must learn how your program
   stores a real one.
4. **Curved sides**: a plotter file has no curves, only many short lines, and
   it rounds to 0.025 mm. Where the sheet says "curve" or "B-spline", draw the
   side again with your program's curve tool and the control points given, and
   use the imported outline only to check the shape.
5. **Graded files**: type the grading of each point from the table. The picture
   shows all sizes nested, the base size in the heavy line.
6. **Name the pieces and sizes exactly as written.** The comparator matches
   pieces by name.
7. **Save one file per sheet**, with the same number in the name
   (\`01\`, \`02\`, …), in your program's format.

If your program cannot do something a sheet asks for (for example a notch with
its own distance in each size), skip that sheet and tell the assistant which
ones you skipped and why.

## Reading the sheets

- Units are millimetres; x grows to the right and y grows **upward**.
- Points are listed in the order of the outline. Your program may number them
  in the other direction; that is fine.
- A notch distance is measured **along the outline**, from the point named, in
  the direction of the point named after "towards". The sheet also gives the
  resulting position in each size, to check.
- Grading is the move of a point **from the base size** (not from the
  neighbouring size).
- "Control points" of a curve are given as positions, not as offsets.

---
`;

fs.mkdirSync(OUT, { recursive: true });
const sheets = [];
for (const file of fs.readdirSync(SRC).filter(f => f.endsWith('.ogp')).sort()) {
  const doc = JSON.parse(fs.readFileSync(path.join(SRC, file), 'utf8'));
  const stem = file.replace(/\.ogp$/, '');
  const p = plt(doc);
  fs.writeFileSync(path.join(OUT, stem + '.plt'), p.text);
  fs.writeFileSync(path.join(OUT, stem + '.svg'), svg(doc));
  sheets.push(sheet(doc, file, p.placed));
}
fs.writeFileSync(path.join(OUT, 'README.md'), INTRO + '\n' + sheets.join('\n---\n\n'));
console.log(`${sheets.length} sheets written to ${path.relative(ROOT, OUT)}/`);
