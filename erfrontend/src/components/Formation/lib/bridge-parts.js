// bridge-parts.js — FBX parts library loader + the part-based combiner.
// Loads named FBX parts per shapes/manifest.json and assembles a bridge from the
// SAME form config (meta / supports[] / spans[]). Roles with no FBX yet fall back
// to a simple placeholder primitive — so it works before the developer's parts
// arrive, and each part slots in the moment it's added to the manifest.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { makeMaterials } from './bridge-real.js';
import { PART_SHAPES } from './bridge-part-shapes.js';
export { makeMaterials };

export const ROLES = ['pile','pile_cap','footing','well','pier_lift','pier_cap','abutment','return_wall','bearing',
  'psc_slab','rcc_slab','psc_girder','steel_girder','composite_girder','box_girder','owg','cable_stayed','deck_slab','diaphragm','track','parapet','rcc_box','rcc_twin_box','box_slab','hume_pipe'];

export async function loadLibrary(manifest, base = 'shapes/') {
  const loader = new FBXLoader(), lib = {}, upm = manifest.units_per_metre || 1, parts = manifest.parts || {};
  await Promise.all(ROLES.map(role => new Promise(res => {
    const file = parts[role];
    if (!file) { lib[role] = { ok: false }; return res(); }
    loader.load(encodeURI(base + file), obj => {
      obj.rotation.x = -Math.PI / 2;                 // Revit/Bentley Z-up → Three.js Y-up (stand upright)
      if (upm !== 1) obj.scale.setScalar(1 / upm);
      obj.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3());
      obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;        // base on y=0, centred x/z
      obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
      const bb = new THREE.Box3().setFromObject(obj);
      lib[role] = { ok: true, tpl: obj, size: bb.getSize(new THREE.Vector3()) }; res();
    }, undefined, () => { lib[role] = { ok: false }; res(); });
  })));
  return lib;
}

// ── placement helpers ──
const has = (lib, r) => lib[r] && lib[r].ok;
function put(g, lib, role, x, y, z, ry, sx) { const o = lib[role].tpl.clone(true); o.position.set(x, y, z); if (ry) o.rotation.y = ry; if (sx && sx !== 1) o.scale.x *= sx; g.add(o); return o; }
const b = (g, m, w, h, d, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); };
const c = (g, m, r, h, x, y, z) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); };
// realistic placeholder: build the shared part-shape (base-anchored) and position it
const ph = (g, M, role, o, x, y, z, ry) => { const obj = PART_SHAPES[role](M, o); obj.position.set(x, y, z); if (ry) obj.rotation.y = ry; g.add(obj); return obj; };
// attach identity to a placed part instance → enables click-to-inspect + progress colouring
function tag(obj, meta) { if (obj) { obj.userData = Object.assign({ part: true }, meta); obj.name = meta.id || obj.name; } return obj; }
const srcOf = (lib, r) => (lib[r] && lib[r].ok) ? 'FBX' : 'placeholder';

function support(g, M, lib, sup, x, end, Y0, W, idx, nSup, girderFam, rNib) {
  const f = sup.foundation || {}, ft = f.type || 'Pile Foundation', nP = (f.piles || []).length, nL = Math.max(1, (sup.lifts || []).length || 3);
  const sl = end ? `A${idx === 0 ? 1 : 2}` : `P${idx}`;                  // support label: abutments A1/A2, piers P1..
  let base = 1.3;
  if (ft === 'Pile Foundation') {
    tag(has(lib, 'pile_cap') ? put(g, lib, 'pile_cap', x, 0, 0) : ph(g, M, 'pile_cap', { w: end ? 7 : 5.5, h: 1.3, d: W + 3 }, x, 0, 0), { id: `${sl}-PCAP`, role: 'pile_cap', label: `${sl} · pile cap`, group: sl, kind: ft, source: srcOf(lib, 'pile_cap') });
    const cols = 2, rows = Math.ceil(Math.max(1, nP) / cols);
    for (let p = 0; p < nP; p++) { const cx = x + ((p % 2) - 0.5) * 1.8, cz = (Math.floor(p / cols) - (rows - 1) / 2) * 2.0;
      tag(has(lib, 'pile') ? put(g, lib, 'pile', cx, -3.6, cz) : ph(g, M, 'pile', { r: 0.4, h: 4 }, cx, -4, cz), { id: `${sl}-PILE-${p + 1}`, role: 'pile', label: `${sl} · pile ${p + 1}`, group: sl, kind: ft, source: srcOf(lib, 'pile') }); }
  } else if (ft === 'Open Foundation') { tag(has(lib, 'footing') ? put(g, lib, 'footing', x, 0, 0) : ph(g, M, 'footing', { w: end ? 7.5 : 6, h: 1.6, d: W + 3.5 }, x, 0, 0), { id: `${sl}-FOOT`, role: 'footing', label: `${sl} · open footing`, group: sl, kind: ft, source: srcOf(lib, 'footing') }); base = 1.6; }
  else { tag(has(lib, 'well') ? put(g, lib, 'well', x, 0, 0) : ph(g, M, 'well', { r: 2.6, h: 4.2 }, x, 0, 0), { id: `${sl}-WELL`, role: 'well', label: `${sl} · well`, group: sl, kind: ft, source: srcOf(lib, 'well') }); base = 4.0; }

  const capH = 1.1, top = Y0 - capH, segH = (top - base) / nL;
  if (end) {
    const farEnd = idx === nSup - 1, aRy = farEnd ? Math.PI : 0, outX = farEnd ? 1 : -1;   // outward = away from the span
    // abutment WITHOUT baked-in wings — Return wall, Wing/Dirt wall and Approach slab are now their OWN parts (per the nomenclature)
    tag(has(lib, 'abutment') ? put(g, lib, 'abutment', x, base, 0, aRy) : ph(g, M, 'abutment', { h: top - base, w: 6, d: W + 1.2, wings: false, footing: false }, x, base, 0, aRy), { id: `${sl}-ABUT`, role: 'abutment', label: `Abutment ${sl}`, group: sl, kind: 'Abutment', source: srcOf(lib, 'abutment') });
    tag(has(lib, 'return_wall') ? put(g, lib, 'return_wall', x + outX * 0.6, base, 0, aRy)
        : ph(g, M, 'return_wall', { w: 6, t: 0.5, W, ...(rNib || {}) }, x + outX * 0.5, base, 0, aRy),
      { id: `${sl}-RWALL`, role: 'return_wall', label: `${sl} · return wall`, group: sl, kind: 'Return wall', source: srcOf(lib, 'return_wall') });
    tag(ph(g, M, 'wing_wall', { h: top - base + 0.2, w: 6, W }, x + outX * 0.5, base, 0, aRy),
      { id: `${sl}-WING`, role: 'wing_wall', label: `${sl} · wing / dirt wall`, group: sl, kind: 'Wing/Dirt wall', source: 'ph' });
    if (girderFam) tag(ph(g, M, 'approach_slab', { W, len: 4.5 }, x + outX * 3.4, Y0, 0),   // approach slab: girders only (not slab bridges, per nomenclature)
      { id: `${sl}-APPR`, role: 'approach_slab', label: `${sl} · approach slab`, group: sl, kind: 'Approach slab', source: 'ph' });
  }
  else for (let l = 0; l < nL; l++) {                                   // stack pier lifts
    const yy = base + l * segH;
    tag(has(lib, 'pier_lift') ? put(g, lib, 'pier_lift', x, yy, 0) : ph(g, M, 'pier_lift', { w: 3, h: segH - 0.06, d: 3.4 }, x, yy, 0), { id: `${sl}-LIFT-${l + 1}`, role: 'pier_lift', label: `${sl} · lift ${l + 1}`, group: sl, kind: 'Pier lift', source: srcOf(lib, 'pier_lift') });
  }
  tag(has(lib, 'pier_cap') ? put(g, lib, 'pier_cap', x, top, 0) : ph(g, M, 'pier_cap', { w: end ? 5.4 : 3.4, h: capH, d: W + 1.4, peds: Math.max(2, Math.round(W / 2.5)) }, x, top, 0), { id: `${sl}-CAP`, role: 'pier_cap', label: `${sl} · cap`, group: sl, kind: 'Cap', source: srcOf(lib, 'pier_cap') });
  // Bearing / Pedestal — a tracked PMIS component; sits on the cap under each span end (girders only, not slabs)
  if (girderFam) tag(ph(g, M, 'bearing', { s: Math.min(2, Math.max(1.1, W / 3)) }, x, top + capH, 0),
    { id: `${sl}-BEAR`, role: 'bearing', label: `${sl} · bearing / pedestal`, group: sl, kind: 'Bearing/Pedestal', source: 'ph' });
}

const ROLE_BY_KIND = { pscSlab:'psc_slab', rccSlab:'rcc_slab', pscGirder:'psc_girder', iGirder:'steel_girder', steelGirder:'steel_girder', compositeGirder:'composite_girder', boxGirder:'box_girder', rccBoxGirder:'box_girder', twinBoxGirder:'box_girder', owg:'owg', cableStayed:'cable_stayed' };

function deck(g, M, lib, a, bb, W, dy, lines, sl, show) {
  const L = bb - a, cx = (a + bb) / 2; sl = sl || 'S'; show = show || {};
  if (show.track)                                                                  // track (rail + sleeper + ballast) only if requested
    tag(has(lib, 'track') ? put(g, lib, 'track', cx, dy, 0, 0, L / (lib.track.size.x || L)) : ph(g, M, 'track', { L, W: Math.max(3.4, W - 1.6) }, cx, dy, 0), { id: `${sl}-TRACK`, role: 'track', label: `${sl} · track`, group: sl, kind: 'Track', source: srcOf(lib, 'track') });
  if (show.parapet) { let side = 0; for (const z of [W / 2 - 0.16, -(W / 2 - 0.16)]) { side++;
    tag(has(lib, 'parapet') ? put(g, lib, 'parapet', cx, dy, z, 0, L / (lib.parapet.size.x || L)) : ph(g, M, 'parapet', { L }, cx, dy, z), { id: `${sl}-PARAPET-${side}`, role: 'parapet', label: `${sl} · parapet ${side}`, group: sl, kind: 'Parapet', source: srcOf(lib, 'parapet') }); } }
}

function span(g, M, lib, sp, a, bb, Y0, W, idx, show) {
  const L = bb - a, cx = (a + bb) / 2, kind = sp.memberKind || 'pscSlab', role = ROLE_BY_KIND[kind] || 'psc_girder';
  const nG = Math.max(1, (sp.members || []).length || 5), SLABT = 0.28, sl = `S${idx + 1}`;
  const DECKTOP = Y0 + 2.4;                                   // common track level, raised so the girder sits ABOVE the bearing pad
  const single = (kind === 'boxGirder' || kind === 'rccBoxGirder' || kind === 'twinBoxGirder' || kind === 'owg' || kind === 'cableStayed');
  if (single) {
    if (kind === 'owg') {
      const oy = DECKTOP - 0.4;                               // OWG deck = its bottom chord → place it at the common level
      const o = has(lib, role) ? put(g, lib, role, cx, oy, 0, 0, L / (lib[role].size.x || L)) : ph(g, M, 'owg', { L: L - 0.3, W: W * 0.92, H: 3.8 }, cx, oy, 0);
      tag(o, { id: `${sl}-OWG`, role, label: `${sl} · owg`, group: sl, kind, source: srcOf(lib, role) });
      if (oy > Y0 + 0.05) for (const ex of [a + 0.8, bb - 0.8]) b(g, M.BEAR, 1.0, oy - Y0, W * 0.55, ex, (Y0 + oy) / 2, 0);  // bearings lift the truss from the caps up to deck level
    } else if (kind === 'cableStayed') {
      const oy = DECKTOP - 0.7;                               // cable-stayed deck at the common level; pylon rises above
      const o = has(lib, role) ? put(g, lib, role, cx, oy, 0, 0, L / (lib[role].size.x || L)) : ph(g, M, 'cable_stayed', { L: L - 0.3, W: W * 0.92 }, cx, oy, 0);
      tag(o, { id: `${sl}-CABLE`, role, label: `${sl} · cable-stayed`, group: sl, kind, source: srcOf(lib, role) });
    } else {
      const boxH = 2.4, oy = DECKTOP - boxH, twin = /twin/i.test(kind);   // box top = common deck level
      const o = has(lib, role) ? put(g, lib, role, cx, oy, 0, 0, L / (lib[role].size.x || L)) : ph(g, M, 'box_girder', { L: L - 0.3, W: W * 0.92, h: boxH, twin }, cx, oy, 0);
      tag(o, { id: `${sl}-${role.toUpperCase()}`, role, label: `${sl} · ${kind}`, group: sl, kind, source: srcOf(lib, role) });
    }
    deck(g, M, lib, a, bb, W, DECKTOP, sp.lines, sl, show); return;
  }
  const slab = (kind === 'pscSlab' || kind === 'rccSlab'), GD = slab ? 0.85 : 1.5, pitch = W / nG;
  const memberY = DECKTOP - SLABT - GD;                       // hang members below the common deck
  for (let j = 0; j < nG; j++) { const z = -W / 2 + pitch / 2 + j * pitch;
    tag(has(lib, role) ? put(g, lib, role, cx, memberY, z, 0, L / (lib[role].size.x || L)) : ph(g, M, role, { L: L - 0.3, w: slab ? pitch * 0.82 : pitch * 0.5, h: GD, deck: false }, cx, memberY, z), { id: `${sl}-${slab ? 'SLAB' : 'GIRDER'}-${j + 1}`, role, label: `${sl} · ${slab ? 'slab' : 'girder'} ${j + 1}`, group: sl, kind, source: srcOf(lib, role) });
  }
  if (!slab) tag(has(lib, 'deck_slab') ? put(g, lib, 'deck_slab', cx, DECKTOP - SLABT, 0, 0, L / (lib.deck_slab.size.x || L)) : ph(g, M, 'deck_slab', { L, W, h: SLABT }, cx, DECKTOP - SLABT, 0), { id: `${sl}-DECKSLAB`, role: 'deck_slab', label: `${sl} · deck slab`, group: sl, kind, source: srcOf(lib, 'deck_slab') });   // slab bridge IS the deck — no separate deck slab
  deck(g, M, lib, a, bb, W, DECKTOP, sp.lines, sl, show);
}

function culvert(g, M, lib, config) {
  const type = (config.meta || {}).type || '';
  if (/hume|pipe/i.test(type)) { tag(has(lib, 'hume_pipe') ? put(g, lib, 'hume_pipe', 0, 0, 0) : ph(g, M, 'hume_pipe', { r: 1.4, len: 14 }, 0, 0, 0), { id: 'PIPE-1', role: 'hume_pipe', label: 'Hume pipe culvert', group: 'BOX', kind: 'hume_pipe', source: srcOf(lib, 'hume_pipe') }); return; }
  const box = config.box || {};
  const cells = box.cells || (/twin|double/i.test(type) ? 2 : 1);
  const kind = cells >= 2 ? 'RCC Box Double' : 'RCC Box';
  // real clear dimensions from structure_details ('N x W x H'); absent -> boxDims() defaults
  const dims = { cells };
  if (Number(box.cellW) > 0) dims.cw = Number(box.cellW);
  if (Number(box.cellH) > 0) dims.ch = Number(box.cellH);
  // RCC box ASSEMBLED FROM LIBRARY COMPONENTS — each part tagged so it's clickable + progress-monitored.
  // Status uses the CANONICAL vocabulary (completed/almost/inprogress/notstarted) that the viewer's
  // colour palette understands; default is 'notstarted' — real PMIS progress recolours it when present.
  const comps = [
    ['box_open_foundation', 'Open foundation', 'box_foundation', 'notstarted'],
    ['box_bottom', 'Bottom (octagon)', 'box_bottom', 'notstarted'],
    ['box_bottom_haunch', 'Bottom haunch', 'box_bottom_haunch', 'notstarted'],
    ['box_side_wall', 'Side walls', 'box_side_wall', 'notstarted'],
    ...(cells >= 2 ? [['box_mid_wall', 'Middle partition wall', 'box_mid_wall', 'notstarted']] : []),
    ['box_top_haunch', 'Top haunch', 'box_top_haunch', 'notstarted'],
    ['box_top_slab', 'Top slab', 'box_top_slab', 'notstarted'],
    ['box_return_wall', 'Return walls', 'box_return_wall', 'notstarted'],
    ['box_wing_wall', 'Wing walls', 'box_wing_wall', 'notstarted'],
  ];
  const rNib = config.returnNib || {};                          // optional return-wall tip params (from the part builder)
  comps.forEach(([builder, label, role, status]) => {
    const o = role === 'box_return_wall' ? { ...dims, ...rNib } : dims;
    tag(has(lib, role) ? put(g, lib, role, 0, 0, 0) : ph(g, M, builder, o, 0, 0, 0), { id: `BOX-${role.replace('box_', '').toUpperCase()}`, role, label, group: 'BOX', kind, status, source: srcOf(lib, role) });
  });
}

// collect every tagged part instance's identity (for the inspect panel / progress)
function collectParts(g) { const parts = []; g.traverse(o => { if (o.userData && o.userData.part) parts.push(o.userData); }); return parts; }

export function buildBridge(config, lib, M) {
  const g = new THREE.Group(), meta = config.meta || {}, status = {};
  ROLES.forEach(r => status[r] = !!(lib[r] && lib[r].ok));
  if (config.box || meta.family === 'box') { culvert(g, M, lib, config);
    const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3());
    return { group: g, bounds: { len: Math.max(sz.x, sz.z, 12), height: Math.max(sz.y, 5), W: sz.z }, status, parts: collectParts(g) }; }
  const supports = config.supports || [], spans = config.spans || [], lines = meta.lines === 2 ? 2 : 1, W = lines === 2 ? 11 : 8, Y0 = 11;
  const show = meta.show || {};                                                     // optional deck-furniture parts (track / parapet) — off unless requested
  const xs = []; let x = 0; for (let i = 0; i < supports.length; i++) { if (i > 0) x += (spans[i - 1] && spans[i - 1].length) || 24; xs.push(x); }
  const mid = (xs[0] + xs[xs.length - 1]) / 2;
  const girderFam = spans.some(sp => !/slab/i.test(sp.memberKind || 'pscSlab'));   // bearings + approach slabs are girder-only
  const rNib = config.returnNib || {};                                             // optional return-wall tip params (part builder)
  supports.forEach((sup, i) => support(g, M, lib, sup, xs[i] - mid, i === 0 || i === supports.length - 1, Y0, W, i, supports.length, girderFam, rNib));
  spans.forEach((sp, i) => span(g, M, lib, { ...sp, lines }, xs[i] - mid, xs[i + 1] - mid, Y0, W, i, show));
  return { group: g, bounds: { len: (xs[xs.length - 1] - xs[0]) || 30, height: Y0 + 7, W }, status, parts: collectParts(g) };
}
