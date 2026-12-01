// bridge3d/elevation.js
// ════════════════════════════════════════════════════════════════
//  3D → 2D ELEVATION.
//  Projects a built 3D bridge onto its side elevation (SVG). The
//  horizontal axis is auto-picked as the longer of X/Z, so it works for
//  either the parametric library (bridge3d) or the realistic renderer
//  (bridge-real.js). Levels are exact because they come straight from
//  the model's world bounding boxes.
//    elevationSVG(config, typeEntry)  → from the parametric library (status-coloured)
//    groupToElevationSVG(group)       → from ANY THREE.Group (material-coloured)
//  Box culverts get a dedicated portal elevation (openings + haunches).
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import * as infra from './infra.js';
import { assemble } from './assembler.js';
import { DIMENSIONS } from './dimensions.js';
import { elementPct } from './progress.js';

// ── progress palette (matches the PMIS % thresholds) ──
//   Completed 100% · Almost 90–99% · In progress 1–89% · Not started 0%
export const STYLE = {
  completed:  { fill: '#1b5e20', stroke: '#103d15' },   // deep green   — 100%
  almost:     { fill: '#558b2f', stroke: '#3c6420' },   // olive green  — 90–99%
  inprogress: { fill: '#b5651d', stroke: '#7f4712' },   // burnt amber  — 1–89%
  notstarted: { fill: '#ffffff', stroke: '#9aa3b0' },   // white (outline) — 0% / not started
};
const STATE_ALIAS = {
  done: 'completed', actual: 'completed', complete: 'completed', completed: 'completed',
  'in-progress': 'inprogress', planned: 'inprogress', inprogress: 'inprogress',
  delay: 'inprogress', delayed: 'inprogress',
  'not-started': 'notstarted', pending: 'notstarted', notstarted: 'notstarted',
  notscope: 'notstarted', 'not-in-scope': 'notstarted',
};
// a real progress fraction (0..1) → status state
function pctToState(p) {
  if (p == null) return null;
  if (p >= 0.999) return 'completed';
  if (p >= 0.90)  return 'almost';
  if (p > 0)      return 'inprogress';
  return 'notstarted';
}
const styleOf = res => res.state ? (STYLE[res.state] || STYLE.notstarted)
                                 : { fill: res.fill || '#9e9e9e', stroke: res.stroke || '#334155' };

// Traverse a group → { parts:[{x0,x1,y0,y1,style,round}], minX,maxX,minY,maxY }
//   allowFn(ud) → false drops a part entirely (used to keep only real, listed elements).
function collect(group, colorFn, requireElement, allowFn) {
  group.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  const raw = [];
  group.traverse(o => {
    if (!o.isMesh || o.isLineSegments2 || o.isLine || !o.geometry) return;
    const ud = o.userData || {};
    if (requireElement && !ud.element) return;
    if (allowFn && !allowFn(ud)) return;
    box.setFromObject(o);
    if (!isFinite(box.min.x) || !isFinite(box.min.y)) return;
    raw.push({ min: box.min.clone(), max: box.max.clone(), style: styleOf(colorFn(o, ud)),
               round: o.geometry.type === 'CylinderGeometry' });
  });
  const gb = new THREE.Box3().setFromObject(group);
  const ax = (gb.max.x - gb.min.x) >= (gb.max.z - gb.min.z) ? 'x' : 'z';   // length axis
  const parts = raw.map(r => ({ x0: r.min[ax], x1: r.max[ax], y0: r.min.y, y1: r.max.y, style: r.style, round: r.round }));
  return { parts, minX: gb.min[ax], maxX: gb.max[ax], minY: gb.min.y, maxY: gb.max.y };
}

function renderParts(p, opts = {}) {
  const spanX = (p.maxX - p.minX) || 1, spanY = (p.maxY - p.minY) || 1;
  const H = opts.height || 150, pad = opts.pad != null ? opts.pad : 3;
  const s = (H - 2 * pad) / spanY;
  const W = spanX * s + 2 * pad;
  const X = x => pad + (x - p.minX) * s;
  const Y = y => H - pad - (y - p.minY) * s;
  const sw = opts.stroke != null ? opts.stroke : 1;
  let svg = `<svg viewBox="0 0 ${W.toFixed(1)} ${H}" width="${W.toFixed(1)}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
  if (opts.groundLine !== false && p.minY < -0.01) {
    const gy = Y(0).toFixed(1);
    svg += `<line x1="0" y1="${gy}" x2="${W.toFixed(1)}" y2="${gy}" stroke="#7c3f16" stroke-width="1" stroke-dasharray="4 3" opacity="0.7"/>`;
  }
  p.parts.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
  p.parts.forEach(r => {
    const x = X(r.x0), y = Y(r.y1), w = Math.max(1, (r.x1 - r.x0) * s), h = Math.max(1, (r.y1 - r.y0) * s);
    const rx = r.round ? Math.min(w, h) / 2 : (opts.radius || 0);
    const dash = r.style.dash ? ' stroke-dasharray="3 2"' : '';
    svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" `
         + `fill="${r.style.fill}" stroke="${r.style.stroke}" stroke-width="${sw}" stroke-opacity="0.75"${dash}/>`;
  });
  svg += `</svg>`;
  return { svg, width: W, height: H, aspect: spanX / spanY };
}

// From the parametric library. opts.progress = { elementName: pct 0..1 } colours
// each part by its REAL element progress; otherwise the config's status is used.
export function projectElevation(config, typeEntry, opts = {}) {
  const ctx = { infra, interactive: [] };
  const { group } = assemble(config, typeEntry, ctx);
  const prog = opts.progress;
  // when a real element list is supplied, draw ONLY parts that are in that list
  const allow = (prog && opts.strict !== false) ? (ud => elementPct(prog, ud.element) !== null) : null;
  return collect(group, (o, ud) => {
    if (prog) { const st = pctToState(elementPct(prog, ud.element)); if (st) return { state: st }; }
    return { state: STATE_ALIAS[ud.state] || 'notstarted' };
  }, true, allow);
}

export function elevationSVG(config, typeEntry, opts = {}) {
  if (typeEntry && typeEntry.family === 'box' && opts.progress) return boxElevationSVG(config, typeEntry, opts);
  return renderParts(projectElevation(config, typeEntry, opts), opts);
}

// ── dedicated box-culvert PORTAL elevation (much clearer than a solid rectangle) ──
//   draws the opening(s), raft, side/middle walls, top slab and corner haunches,
//   each coloured by its real element progress.
function boxElevationSVG(config, typeEntry, opts = {}) {
  const D = DIMENSIONS.box;
  const cfgBox = config.box || {};
  const cells = cfgBox.cells || typeEntry.cells || 1;            // REAL cell count from structure_details
  const t = D.wall.th, cw = Number(cfgBox.cellW) > 0 ? Number(cfgBox.cellW) : D.cellW,
        ch = Number(cfgBox.cellH) > 0 ? Number(cfgBox.cellH) : D.clearH, rth = D.raft.th, tth = D.topSlab.th, hs = D.haunch.size;
  const boxW = cells * cw + (cells + 1) * t;             // box portal width
  const H = rth + ch + tth;                              // portal height
  const prog = opts.progress || {};
  const pctOf = cands => { for (const c of cands) if (c in prog) return prog[c]; return null; };
  const has = cands => pctOf(cands) != null;             // is this element in the structure's list?
  const state = cands => pctToState(pctOf(cands)) || 'notstarted';

  // retaining / wing walls flank the box — drawn ONLY when they are in the list
  const rwL = pctOf(['Retaining Wall-1']), rwR = pctOf(['Retaining Wall-2']);
  const rwW = t * 1.7, gap = t * 0.7;
  const leftPad = rwL != null ? rwW + gap : 0, rightPad = rwR != null ? rwW + gap : 0;
  const W = leftPad + boxW + rightPad, O = leftPad;      // O = box origin x

  const Hpx = opts.height || 120, pad = opts.pad != null ? opts.pad : 3;
  const sc = (Hpx - 2 * pad) / H, Wpx = W * sc + 2 * pad;
  const X = x => pad + x * sc, Y = y => Hpx - pad - y * sc;
  const sw = opts.stroke != null ? opts.stroke : 0.8;
  const box = (x0, y0, w, h, stName) => { const st = STYLE[stName] || STYLE.notstarted;
    return `<rect x="${X(x0).toFixed(1)}" y="${Y(y0 + h).toFixed(1)}" width="${(w * sc).toFixed(1)}" height="${(h * sc).toFixed(1)}" `
         + `fill="${st.fill}" stroke="${st.stroke}" stroke-width="${sw}"${st.dash ? ' stroke-dasharray="3 2"' : ''}/>`; };
  const tri = (x, y, dx, dy, stName) => { const st = STYLE[stName] || STYLE.notstarted;
    return `<polygon points="${X(x).toFixed(1)},${Y(y).toFixed(1)} ${X(x + dx).toFixed(1)},${Y(y).toFixed(1)} ${X(x).toFixed(1)},${Y(y + dy).toFixed(1)}" `
         + `fill="${st.fill}" stroke="${st.stroke}" stroke-width="${sw}"/>`; };

  let svg = `<svg viewBox="0 0 ${Wpx.toFixed(1)} ${Hpx}" width="${Wpx.toFixed(1)}" height="${Hpx}" xmlns="http://www.w3.org/2000/svg">`;
  for (let c = 0; c < cells; c++) { const x0 = O + t + c * (cw + t);            // cell openings (hollow)
    svg += `<rect x="${X(x0).toFixed(1)}" y="${Y(rth + ch).toFixed(1)}" width="${(cw * sc).toFixed(1)}" height="${(ch * sc).toFixed(1)}" fill="#f3f5f8" stroke="none"/>`; }
  if (has(['Raft'])) svg += box(O, 0, boxW, rth, state(['Raft']));
  for (let c = 0; c <= cells; c++) {                                            // side / middle walls
    const x0 = O + c * (cw + t), mid = c > 0 && c < cells;
    const cands = mid ? ['Wall 2', 'Middle wall'] : (c === 0 ? ['Wall 1', 'Wall'] : ['Wall 2', 'Wall']);
    if (has(cands)) svg += box(x0, rth, t, ch, state(cands));
  }
  if (has(['Top slab', 'Top Slab', 'Deck'])) svg += box(O, rth + ch, boxW, tth, state(['Top slab', 'Top Slab', 'Deck']));
  if (has(['Bottom Haunch', 'Bottom haunch'])) { const st = state(['Bottom Haunch', 'Bottom haunch']);
    for (let c = 0; c < cells; c++) { const xl = O + t + c * (cw + t), xr = xl + cw;
      svg += tri(xl, rth, hs, hs, st) + tri(xr, rth, -hs, hs, st); } }
  if (has(['Top Haunch', 'Top haunch'])) { const st = state(['Top Haunch', 'Top haunch']);
    for (let c = 0; c < cells; c++) { const xl = O + t + c * (cw + t), xr = xl + cw;
      svg += tri(xl, rth + ch, hs, -hs, st) + tri(xr, rth + ch, -hs, -hs, st); } }
  // retaining / wing walls (flanking panels)
  if (rwL != null) svg += box(0, 0, rwW, rth + ch * 0.92, pctToState(rwL) || 'notstarted');
  if (rwR != null) svg += box(O + boxW + gap, 0, rwW, rth + ch * 0.92, pctToState(rwR) || 'notstarted');
  svg += `</svg>`;
  return { svg, width: Wpx, height: Hpx, aspect: W / H };
}

// From any prebuilt THREE.Group (e.g. the realistic renderer) — material colours.
export function groupToElevationSVG(group, opts) {
  const p = collect(group, o => ({ fill: (o.material && o.material.color) ? '#' + o.material.color.getHexString() : '#94a3b8', stroke: '#334155' }), false);
  return renderParts(p, opts);
}
