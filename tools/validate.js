#!/usr/bin/env node
// OpenGarPat validator — no dependencies.
// 1) checks the file against schema/opengarpat-0.1.schema.json (the subset of
//    JSON Schema that the schema uses);
// 2) checks the rules a schema cannot express (references, sizes, geometry).
// Usage: node tools/validate.js file.json [more.json ...]
'use strict';
const fs = require('fs');
const path = require('path');

const SCHEMA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schema', 'opengarpat-0.1.schema.json'), 'utf8'));

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

// --- JSON Schema subset: type, const, enum, pattern, minLength, minimum, required,
// properties, additionalProperties (schema), items, minItems, maxItems, $ref ---
function checkSchema(v, s, where, errs) {
  if (s.$ref) {
    const target = s.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o && o[k], SCHEMA);
    if (!target) { errs.push(where + ': schema reference not found ' + s.$ref); return; }
    return checkSchema(v, target, where, errs);
  }
  const t = typeOf(v);
  if (s.type) {
    const ok = s.type === t || (s.type === 'number' && t === 'integer');
    if (!ok) { errs.push(where + ': expected ' + s.type + ', found ' + t); return; }
  }
  if ('const' in s && v !== s.const) errs.push(where + ': must be ' + JSON.stringify(s.const));
  if (s.enum && !s.enum.includes(v)) errs.push(where + ': must be one of ' + s.enum.join(', '));
  if (typeof v === 'string') {
    if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(where + ': does not match ' + s.pattern);
    if (s.minLength != null && v.length < s.minLength) errs.push(where + ': too short');
  }
  if (typeof v === 'number' && s.minimum != null && v < s.minimum) errs.push(where + ': must be >= ' + s.minimum);
  if (t === 'array') {
    if (s.minItems != null && v.length < s.minItems) errs.push(where + ': needs at least ' + s.minItems + ' items');
    if (s.maxItems != null && v.length > s.maxItems) errs.push(where + ': at most ' + s.maxItems + ' items');
    if (s.items) v.forEach((it, i) => checkSchema(it, s.items, where + '[' + i + ']', errs));
  }
  if (t === 'object') {
    (s.required || []).forEach(k => { if (!(k in v)) errs.push(where + ': missing "' + k + '"'); });
    for (const k of Object.keys(v)) {
      if (s.properties && s.properties[k]) checkSchema(v[k], s.properties[k], where + '.' + k, errs);
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') checkSchema(v[k], s.additionalProperties, where + '.' + k, errs);
    }
  }
}

function unique(list, what, where, errs) {
  const seen = new Set();
  list.forEach(id => { if (seen.has(id)) errs.push(where + ': duplicate ' + what + ' "' + id + '"'); seen.add(id); });
  return seen;
}

// signed area of the polygon through the nodes (curves ignored): > 0 is counter-clockwise
function area(nodes) {
  let a = 0;
  for (let i = 0; i < nodes.length; i++) { const p = nodes[i], q = nodes[(i + 1) % nodes.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}

function checkRules(doc, errs, warns) {
  const sets = new Map();
  unique((doc.sizeSets || []).map(s => s.id), 'size set', 'sizeSets', errs);
  (doc.sizeSets || []).forEach((s, i) => {
    const w = 'sizeSets[' + i + ']';
    unique(s.sizes || [], 'size', w + '.sizes', errs);
    if (!(s.sizes || []).includes(s.base)) errs.push(w + ': base "' + s.base + '" is not in sizes');
    sets.set(s.id, new Set(s.sizes || []));
  });
  const mats = unique((doc.materials || []).map(m => m.id), 'material', 'materials', errs);
  unique((doc.pieces || []).map(p => p.id), 'piece', 'pieces', errs);
  const pieceNodes = new Map();

  (doc.pieces || []).forEach((p, i) => {
    const w = 'pieces[' + i + '] (' + p.id + ')';
    const sizes = sets.get(p.sizeSet);
    if (!sizes) errs.push(w + ': unknown sizeSet "' + p.sizeSet + '"');
    if (p.material != null && !mats.has(p.material)) errs.push(w + ': unknown material "' + p.material + '"');
    const nodes = (p.outline && p.outline.nodes) || [];
    const ids = unique(nodes.map(n => n.id), 'node', w + '.outline', errs);
    pieceNodes.set(p.id, ids);
    if (nodes.length >= 3) {
      const a = area(nodes);
      if (Math.abs(a) < 1e-9) errs.push(w + ': outline has no area');
      else if (a < 0) warns.push(w + ': outline is clockwise (counter-clockwise is recommended)');
    }
    const checkGrade = (g, where) => { if (g && sizes) Object.keys(g).forEach(s => { if (!sizes.has(s)) errs.push(where + ': size "' + s + '" is not in size set "' + p.sizeSet + '"'); }); };
    nodes.forEach(n => { checkGrade(n.grade, w + ' node ' + n.id + ' grade'); checkGrade(n.gradeHandles, w + ' node ' + n.id + ' gradeHandles'); });
    const sa = p.seamAllowance;
    if (sa && sa.edges) sa.edges.forEach((e, k) => { ['from', 'to'].forEach(f => { if (!ids.has(e[f])) errs.push(w + '.seamAllowance.edges[' + k + ']: unknown node "' + e[f] + '"'); }); });
    unique((p.notches || []).map(n => n.id), 'notch', w + '.notches', errs);
    (p.notches || []).forEach(n => {
      const at = n.at || {}; const wn = w + ' notch ' + n.id;
      if (!ids.has(at.node)) errs.push(wn + ': unknown node "' + at.node + '"');
      if (at.mode === 'proportional' && !ids.has(at.toNode)) errs.push(wn + ': mode "proportional" needs a valid toNode');
      if (at.mode === 'perSize' && !at.distances) errs.push(wn + ': mode "perSize" needs distances');
      if (at.distances && sizes) Object.keys(at.distances).forEach(s => { if (!sizes.has(s)) errs.push(wn + ': size "' + s + '" is not in the size set'); });
    });
    unique((p.internals || []).map(n => n.id), 'internal mark', w + '.internals', errs);
    (p.internals || []).forEach(m => {
      const wm = w + ' internal ' + m.id;
      const need = { drill: ['x', 'y'], button: ['x', 'y', 'diameter'], buttonhole: ['x', 'y', 'length'], line: ['nodes'], fold: ['from', 'to'], text: ['x', 'y', 'text'] }[m.type] || [];
      need.forEach(k => { if (!(k in m)) errs.push(wm + ': type "' + m.type + '" needs "' + k + '"'); });
      checkGrade(m.grade, wm + ' grade');
      if (m.nodes) { unique(m.nodes.map(n => n.id), 'node', wm, errs); m.nodes.forEach(n => checkGrade(n.grade, wm + ' node ' + n.id + ' grade')); }
    });
  });

  unique((doc.seams || []).map(s => s.id), 'seam', 'seams', errs);
  (doc.seams || []).forEach(s => {
    ['a', 'b'].forEach(side => {
      const q = s[side] || {}; const ids = pieceNodes.get(q.piece); const w = 'seam ' + s.id + ' side ' + side;
      if (!ids) { errs.push(w + ': unknown piece "' + q.piece + '"'); return; }
      ['from', 'to'].forEach(f => { if (!ids.has(q[f])) errs.push(w + ': unknown node "' + q[f] + '"'); });
    });
  });
}

function validate(file) {
  const errs = [], warns = [];
  let doc;
  try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { errs: ['not valid JSON: ' + e.message], warns }; }
  checkSchema(doc, SCHEMA, '$', errs);
  if (!errs.length) checkRules(doc, errs, warns);
  return { errs, warns };
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('usage: node tools/validate.js file.json [more.json ...]'); process.exit(2); }
  let bad = 0;
  for (const f of files) {
    const { errs, warns } = validate(f);
    console.log((errs.length ? 'FAIL ' : 'ok   ') + f);
    errs.forEach(e => console.log('   error: ' + e));
    warns.forEach(e => console.log('   warning: ' + e));
    if (errs.length) bad++;
  }
  process.exit(bad ? 1 : 0);
}

module.exports = { validate };
