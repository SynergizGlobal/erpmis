// bridge-part-shapes.js — one realistic builder per bridge part, matching the
// real-photo parts catalogue (Foundation / Substructure / Superstructure /
// Deck furniture / Box culvert). Shared by BOTH the parts-library catalogue and
// the combiner's placeholders, so "how each part looks" lives in one place.
//
// Convention: every builder returns a THREE.Group anchored with its BASE on y=0,
// centred in x/z. Spanning members (girders, slabs, box, owg, deck, track,
// parapet, diaphragm) run along +X, centred at x=0, length = o.L.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMaterials } from './bridge-real.js';
export { makeMaterials };

const GAUGE = 1.676;
const sh = o => { o.castShadow = true; o.receiveShadow = true; return o; };
const box = (g, m, w, h, d, x, y, z, ry) => { const e = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); e.position.set(x, y, z); if (ry) e.rotation.y = ry; g.add(e); return e; };
const cyl = (g, m, rt, rb, h, x, y, z, seg) => { const e = sh(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m)); e.position.set(x, y, z); g.add(e); return e; };

// section profiles extruded along world X
function extrudeX(shape, len) { const ge = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 }); ge.translate(0, 0, -len / 2); ge.rotateY(Math.PI / 2); ge.computeVertexNormals(); return ge; }
function iShape(W, H, webF) { const tf = H * 0.15, tw = Math.max(0.06, W * 0.22 * (webF || 1)), w2 = W / 2, h2 = H / 2, t2 = tw / 2, S = new THREE.Shape();
  S.moveTo(-w2,-h2);S.lineTo(w2,-h2);S.lineTo(w2,-h2+tf);S.lineTo(t2,-h2+tf);S.lineTo(t2,h2-tf);S.lineTo(w2,h2-tf);S.lineTo(w2,h2);S.lineTo(-w2,h2);S.lineTo(-w2,h2-tf);S.lineTo(-t2,h2-tf);S.lineTo(-t2,-h2+tf);S.lineTo(-w2,-h2+tf);S.closePath(); return S; }
function bulbShape(W, H) { const h2=H/2, bw2=W/2, tw2=W*0.33, t2=W*0.17, tb=H*0.22, tt=H*0.12, neck=H*0.1, S=new THREE.Shape();
  S.moveTo(-bw2,-h2);S.lineTo(bw2,-h2);S.lineTo(bw2,-h2+tb);S.lineTo(t2,-h2+tb+neck);S.lineTo(t2,h2-tt);S.lineTo(tw2,h2-tt);S.lineTo(tw2,h2);S.lineTo(-tw2,h2);S.lineTo(-tw2,h2-tt);S.lineTo(-t2,h2-tt);S.lineTo(-t2,-h2+tb+neck);S.lineTo(-bw2,-h2+tb);S.closePath(); return S; }
function boxCellShape(W, H, trapez) { const w2=W/2,h2=H/2,inset=trapez?W*0.16:0,t=Math.min(W,H)*0.16,S=new THREE.Shape();
  S.moveTo(-w2,-h2);S.lineTo(w2,-h2);S.lineTo(w2-inset,h2);S.lineTo(-w2+inset,h2);S.closePath();
  const iw=w2-t,ih=h2-t,ii=inset*0.6,ho=new THREE.Path(); ho.moveTo(-iw,-ih);ho.lineTo(iw,-ih);ho.lineTo(iw-ii,ih);ho.lineTo(-iw+ii,ih);ho.closePath(); S.holes.push(ho); return S; }
// real box-girder section (base on y=0): wide top DECK with cantilever overhangs, sloped webs, RECTANGULAR cell(s)
function boxGirderShape(W, h, cells) { cells = cells || 1;
  const td = h * 0.26, bs = h * 0.16, webT = W * 0.05, topHalf = W * 0.32, botHalf = W * 0.25, top = h - td, bot = bs;
  const S = new THREE.Shape();
  S.moveTo(-W / 2, h); S.lineTo(W / 2, h); S.lineTo(W / 2, top); S.lineTo(topHalf, top); S.lineTo(botHalf, 0); S.lineTo(-botHalf, 0); S.lineTo(-topHalf, top); S.lineTo(-W / 2, top); S.closePath();
  const inner = botHalf - webT;                                          // rectangular cell(s)
  if (cells === 1) { const ho = new THREE.Path(); ho.moveTo(-inner, bot); ho.lineTo(inner, bot); ho.lineTo(inner, top); ho.lineTo(-inner, top); ho.closePath(); S.holes.push(ho); }
  else { const mid = webT * 0.9; for (const sgn of [-1, 1]) { const a = sgn < 0 ? -inner : mid, b = sgn < 0 ? -mid : inner; const ho = new THREE.Path(); ho.moveTo(a, bot); ho.lineTo(b, bot); ho.lineTo(b, top); ho.lineTo(a, top); ho.closePath(); S.holes.push(ho); } }
  return S; }
const beam = (g, mat, shape, len, y) => { const e = sh(new THREE.Mesh(extrudeX(shape, len), mat)); e.position.y = y; g.add(e); return e; };

// trapezoidal retaining wall: length along x (tall at +x, sloping down to +x*0.35 at -x), thickness t along z, base on y=0
function trapezWall(M, len, h, t) { const g = new THREE.Group(), l2 = len / 2, S = new THREE.Shape();
  S.moveTo(-l2, 0); S.lineTo(l2, 0); S.lineTo(l2, h); S.lineTo(-l2, h * 0.4); S.closePath();
  const ge = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }); ge.translate(0, 0, -t / 2); ge.computeVertexNormals();
  g.add(sh(new THREE.Mesh(ge, M.PIER))); return g; }
// right-triangle wing wall: vertical edge at +x (height h), hypotenuse sloping down to the point at -x; thickness t along z, base on y=0
function triWall(M, len, h, t, mat) { const g = new THREE.Group(), l2 = len / 2, S = new THREE.Shape();
  S.moveTo(-l2, 0); S.lineTo(l2, 0); S.lineTo(l2, h); S.closePath();
  const ge = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }); ge.translate(0, 0, -t / 2); ge.computeVertexNormals();
  g.add(sh(new THREE.Mesh(ge, mat || M.PIER))); return g; }
// thin cable / strut between two world points
function strut(g, m, p1, p2, r) { const d = new THREE.Vector3().subVectors(p2, p1), len = d.length(); const e = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), m)); e.position.copy(p1).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(e); return e; }
// annulus section for a pipe (outer radius ro, inner ri)
function pipeShape(ro, ri) { const S = new THREE.Shape(); S.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); S.holes.push(h); return S; }
// rectangular headwall with a circular opening
function headwallShape(W, H, holeR, holeY) { const S = new THREE.Shape(); S.moveTo(-W / 2, 0); S.lineTo(W / 2, 0); S.lineTo(W / 2, H); S.lineTo(-W / 2, H); S.closePath(); const h = new THREE.Path(); h.absarc(0, holeY, holeR, 0, Math.PI * 2, true); S.holes.push(h); return S; }

// Warren through-truss, base-anchored, centred on x
function truss(g, M, L, W, H) {
  const N = Math.max(4, Math.round(L / 3.0)), pL = L / N, zc = W / 2, t = 0.18, a = -L / 2, deckY = 0.4, y0 = deckY;
  const bx = i => a + i * pL, geos = [];
  const seg = (w, h, x, y, z, ang) => { const bb = new THREE.BoxGeometry(w, h, 0.4); if (ang) bb.rotateZ(ang); bb.translate(x, y, z); geos.push(bb); };
  const dl = Math.sqrt(pL * pL + H * H), ang = Math.atan2(H, pL);
  for (const z of [zc, -zc]) {
    seg(L, t, 0, y0, z);                                       // bottom chord (full)
    seg(L - 2 * pL, t, 0, y0 + H, z);                          // top chord (one panel shorter EACH end → both ends raked)
    for (let i = 1; i <= N - 1; i++) seg(t, H, bx(i), y0 + H / 2, z);            // verticals
    seg(dl, 0.5, (bx(0) + bx(1)) / 2, y0 + H / 2, z, ang);     // LEFT raked end post
    seg(dl, 0.5, (bx(N - 1) + bx(N)) / 2, y0 + H / 2, z, -ang); // RIGHT raked end post (symmetric)
    for (let i = 1; i <= N - 2; i++) seg(dl, t, (bx(i) + bx(i + 1)) / 2, y0 + H / 2, z, (i % 2 === 1) ? ang : -ang); // Warren diagonals
  }
  for (let i = 1; i <= N - 1; i++) { const cb = new THREE.BoxGeometry(t, t, W); cb.translate(bx(i), y0 + H, 0); geos.push(cb); }
  g.add(sh(new THREE.Mesh(mergeGeometries(geos, false), M.STEEL)));
  box(g, M.DECK, L, deckY, W - 0.3, 0, deckY / 2, 0);
}

// RCC box cross-section: outer rectangle (top slab + bottom slab + side walls) with a FLATTENED-OCTAGON cell per box
// (the octagon corners are the 45° haunches). For 2 cells the middle wall is solid ("filled").
function octBoxShape(cells, cw, ch, wallT, haunch) {
  const OW = cells * cw + (cells + 1) * wallT, OH = ch + 2 * wallT, S = new THREE.Shape();
  S.moveTo(-OW / 2, 0); S.lineTo(OW / 2, 0); S.lineTo(OW / 2, OH); S.lineTo(-OW / 2, OH); S.closePath();
  const hw = cw / 2, hh = ch / 2, c = haunch, cyc = wallT + hh;
  for (let i = 0; i < cells; i++) { const cx = -OW / 2 + wallT + cw / 2 + i * (cw + wallT), ho = new THREE.Path();
    ho.moveTo(cx - hw + c, cyc - hh); ho.lineTo(cx + hw - c, cyc - hh); ho.lineTo(cx + hw, cyc - hh + c); ho.lineTo(cx + hw, cyc + hh - c);
    ho.lineTo(cx + hw - c, cyc + hh); ho.lineTo(cx - hw + c, cyc + hh); ho.lineTo(cx - hw, cyc + hh - c); ho.lineTo(cx - hw, cyc - hh + c); ho.closePath();
    S.holes.push(ho); }
  return S;
}
function culvert(M, cells, o = {}) {
  const g = new THREE.Group(), cw = o.cellW || 4.5, ch = o.clearH || 3.2, wallT = 0.6, haunch = Math.min(cw, ch) * 0.18, len = o.len || 12;
  const OW = cells * cw + (cells + 1) * wallT, OH = ch + 2 * wallT;
  box(g, M.PIER, len + 1.2, 0.45, OW + 1.6, 0, -0.225, 0);                          // open foundation raft (box sits on it)
  const ge = new THREE.ExtrudeGeometry(octBoxShape(cells, cw, ch, wallT, haunch), { depth: len, bevelEnabled: false });
  ge.translate(0, 0, -len / 2); ge.rotateY(Math.PI / 2);
  g.add(sh(new THREE.Mesh(ge, M.CONC)));                                             // barrel: top slab + side walls + bottom + haunches (octagon cell)
  if (o.plusSlab) box(g, M.DECK, len + 1.5, 0.4, OW + 1, 0, OH + 0.2, 0);
  return g;
}

// ── RCC box decomposed into individual components (shared dims so they assemble into the box) ──
function boxDims(o) { const cells = o.cells || 1, cw = o.cw || 4.5, ch = o.ch || 3.2, wallT = o.wallT || 0.6, haunch = o.haunch || 0.55, len = o.len || 12, OH = ch + 2 * wallT, OW = cells * cw + (cells + 1) * wallT;
  return { cells, cw, ch, wallT, haunch, len, OW, OH, apron: OH * 0.8, cellX: i => -OW / 2 + wallT + cw / 2 + i * (cw + wallT) }; }
// 45° haunch prism at an inner corner (zc,yc); legs go in (sz,sy); cross-section in z-y, extruded along x
function haunchPrism(mat, len, c, zc, yc, sz, sy) { const S = new THREE.Shape();
  S.moveTo(zc, yc); S.lineTo(zc + sz * c, yc); S.lineTo(zc, yc + sy * c); S.closePath();
  return sh(new THREE.Mesh(extrudeX(S, len), mat)); }
// sloped (trapezoid) wall mesh in a given material, runs along x, base on y=0
function trapezMesh(mat, len, h, t) { const l2 = len / 2, S = new THREE.Shape();
  S.moveTo(-l2, 0); S.lineTo(l2, 0); S.lineTo(l2, h); S.lineTo(-l2, h * 0.4); S.closePath();
  const ge = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }); ge.translate(0, 0, -t / 2); return sh(new THREE.Mesh(ge, mat)); }
// distinct colours for the 6 box components (used by the catalogue + the assembled view)
export function boxPartMaterials() { return {
  found:      new THREE.MeshStandardMaterial({ color: 0x9c8a6a, roughness: 0.95 }),
  bottom:     new THREE.MeshStandardMaterial({ color: 0x3f86c6, roughness: 0.7, metalness: 0.1 }),
  side:       new THREE.MeshStandardMaterial({ color: 0x47ad7e, roughness: 0.7, metalness: 0.1 }),
  mid:        new THREE.MeshStandardMaterial({ color: 0xd98452, roughness: 0.7, metalness: 0.1 }),
  topHaunch:  new THREE.MeshStandardMaterial({ color: 0xe2a23a, roughness: 0.7, metalness: 0.1 }),
  topSlab:    new THREE.MeshStandardMaterial({ color: 0xcf5570, roughness: 0.7, metalness: 0.1 }),
  returnWall: new THREE.MeshStandardMaterial({ color: 0x8a7bd8, roughness: 0.7, metalness: 0.1 }),
}; }

// ── the builders ──
export const PART_SHAPES = {
  // FOUNDATION
  pile(M, o = {}) { const g = new THREE.Group(), r = o.r || 0.4, h = o.h || 5;
    cyl(g, M.PIER, r * 0.9, r, h, 0, h / 2, 0, 16);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(g, M.RAIL, 0.03, 0.03, 0.7, Math.cos(a) * r * 0.7, h + 0.32, Math.sin(a) * r * 0.7, 6); }
    return g; },
  pile_cap(M, o = {}) { const g = new THREE.Group(), w = o.w || 5.5, h = o.h || 1.3, d = o.d || 7;
    box(g, M.PIER, w, h, d, 0, h / 2, 0);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cyl(g, M.RAIL, 0.04, 0.04, 0.5, i * w * 0.3, h + 0.22, j * d * 0.3, 6);
    return g; },
  footing(M, o = {}) { const g = new THREE.Group(), w = o.w || 6, h = o.h || 1.6, d = o.d || 7;
    const h1 = h * 0.45, h2 = h * 0.3, h3 = h - h1 - h2;
    box(g, M.PIER, w, h1, d, 0, h1 / 2, 0);
    box(g, M.PIER, w * 0.7, h2, d * 0.7, 0, h1 + h2 / 2, 0);
    box(g, M.PIER, w * 0.42, h3, d * 0.42, 0, h1 + h2 + h3 / 2, 0);
    return g; },
  well(M, o = {}) { const g = new THREE.Group(), r = o.r || 2.6, shH = (o.h || 4.2) - 1.0;
    cyl(g, M.PIER, r, r, shH, 0, shH / 2, 0, 36);                       // circular caisson (well curb)
    cyl(g, M.CAP, r * 1.12, r * 1.12, 1.0, 0, shH + 0.5, 0, 36);        // circular well cap
    return g; },

  // SUBSTRUCTURE
  pier_lift(M, o = {}) { const g = new THREE.Group(), w = o.w || 3, h = o.h || 3, d = o.d || 3.4;
    box(g, M.PIER, w, h, d, 0, h / 2, 0);
    box(g, M.CAP, w * 1.03, 0.06, d * 1.03, 0, 0.03, 0);  // construction joint
    return g; },
  pier_cap(M, o = {}) { const g = new THREE.Group(), w = o.w || 3.4, h = o.h || 1.1, d = o.d || 9;
    box(g, M.CAP, w, h, d, 0, h / 2, 0);
    const n = o.peds || 3; for (let i = 0; i < n; i++) box(g, M.PIER, w * 0.6, 0.25, 0.6, 0, h + 0.12, (i - (n - 1) / 2) * (d / (n + 0.3)));
    return g; },
  abutment(M, o = {}) { const g = new THREE.Group(), H = o.h || 7, w = o.w || 3.5, d = o.d || 9, wings = o.wings !== false, foot = o.footing !== false;
    let baseY = 0;
    if (foot) { const pcc = 0.3, fH = 1.0; box(g, M.DECK, w + 2.1, pcc, d + 1.7, 0, pcc / 2, 0); box(g, M.PIER, w + 1.6, fH, d + 1.2, 0, pcc + fH / 2, 0); baseY = pcc + fH; }  // PCC/lean concrete + footing
    const stemH = H - baseY - 0.5;
    box(g, M.PIER, w, stemH * 0.5, d, -w * 0.08, baseY + stemH * 0.25, 0);          // battered stem — thicker lower, set back
    box(g, M.PIER, w * 0.72, stemH * 0.5, d, w * 0.06, baseY + stemH * 0.75, 0);    // thinner upper, toward the front
    box(g, M.CAP, w * 0.72, 0.45, d, w * 0.06, baseY + stemH + 0.22, 0);            // bridge seat (top of abutment)
    const nb = Math.max(2, Math.round(d / 3));
    for (let i = 0; i < nb; i++) box(g, M.BEAR, 0.6, 0.22, 0.6, w * 0.06, baseY + stemH + 0.56, (i - (nb - 1) / 2) * (d / (nb + 0.3)));  // bearings carry the girder
    box(g, M.PIER, w * 0.18, 1.1, d, -w * 0.31, baseY + stemH + 0.55, 0);           // dirt / back wall (retains backfill)
    if (wings) for (const s of [-1, 1]) {                                          // both wing walls SPLAY OUTWARD (toward the connecting roads), pivoting at the abutment end
      const rl = w * 1.9, holder = new THREE.Group(), ww = trapezWall(M, rl, stemH, 0.5);
      ww.position.x = -rl / 2;                                                       // tall (+x) end at the holder origin, sloping down going back
      holder.add(ww); holder.position.set(0, baseY, s * (d / 2 - 0.3)); holder.rotation.y = s * 0.6; g.add(holder);
    }
    return g; },
  // RETURN wall — the BASE under the wing: a low strip running OUTWARD along the road, with a small 90° nib at the far end
  return_wall(M, o = {}) { const g = new THREE.Group(), w = o.w || 6, W = o.W || 8, baseH = 0.9, t = o.t || 0.5, rl = w * 1.7;   // rl matches the wing wall length
    const nib = (o.nib != null ? o.nib : 1), nibH = o.nibH || 1.6, nibLen = o.nibLen || 1.6, nibDir = (o.nibDir != null ? o.nibDir : 1);
    for (const s of [-1, 1]) {
      const holder = new THREE.Group();
      box(holder, M.PIER, rl, baseH, t + 0.4, -rl / 2, baseH / 2, 0);              // base slab UNDER the wing (0 → -rl, full length)
      if (nib) box(holder, M.PIER, t, nibH, nibLen, -rl, nibH / 2, nibDir * s * nibLen / 2);   // upturned tip at the outer end
      holder.position.set(0, 0, s * (W / 2 - 0.3)); holder.rotation.y = s * 0.7; g.add(holder);   // SAME z + splay as the wing
    }
    return g; },
  // wing / dirt wall — two trapezoidal walls that SPLAY OUTWARD from the abutment (retain the approach fill)
  wing_wall(M, o = {}) { const g = new THREE.Group(), H = o.h || 5, w = o.w || 6, W = o.W || 8;
    for (const s of [-1, 1]) {
      const rl = w * 1.7, holder = new THREE.Group(), ww = trapezWall(M, rl, H, 0.5);
      ww.position.x = -rl / 2;                                                       // tall end at the pivot, sloping down going outward
      holder.add(ww); holder.position.set(0, 0, s * (W / 2 - 0.3)); holder.rotation.y = s * 0.7; g.add(holder);
    }
    return g; },
  // approach slab — a flat RCC slab on the approach side, at deck level
  approach_slab(M, o = {}) { const g = new THREE.Group(), W = o.W || 8, len = o.len || 4.5, th = 0.35;
    box(g, M.DECK, len, th, W + 0.4, 0, th / 2, 0);
    box(g, M.PIER, len, 0.35, W + 0.9, 0, -0.2, 0);                                  // ballast wall / bed under the slab
    return g; },
  bearing(M, o = {}) { const g = new THREE.Group(), s = o.s || 1.5;   // thin pad (~0.4 m) so the girder sits ON it
    box(g, M.CAP,   s * 1.3,  0.16, s * 1.3,  0, 0.08, 0);            // pedestal on the cap
    box(g, M.BEAR,  s,        0.16, s,        0, 0.24, 0);            // elastomeric bearing
    box(g, M.STEEL, s * 0.95, 0.06, s * 0.95, 0, 0.35, 0);           // top plate (~0.4 total)
    return g; },

  // SUPERSTRUCTURE
  psc_slab(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, w = o.w || 2.6, h = o.h || 0.9;
    const w2 = w / 2, S = new THREE.Shape(); S.moveTo(-w2, 0); S.lineTo(w2, 0); S.lineTo(w2, h); S.lineTo(-w2, h); S.closePath();
    const nV = Math.max(2, Math.round(w / 0.7)), r = h * 0.3;                       // circular voids (voided slab) — visible on the ends
    for (let i = 0; i < nV; i++) { const cz = -w2 + (w / (nV + 1)) * (i + 1); const ho = new THREE.Path(); ho.absarc(cz, h / 2, r, 0, Math.PI * 2, true); S.holes.push(ho); }
    const ge = extrudeX(S, L); g.add(sh(new THREE.Mesh(ge, M.CONC)));
    return g; },
  rcc_slab(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, w = o.w || 2.6, h = o.h || 0.75;
    box(g, M.CONC, L, h, w, 0, h / 2, 0); return g; },
  psc_girder(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, w = o.w || 1.1, h = o.h || 1.7;
    beam(g, M.CONC, bulbShape(w, h), L, h / 2); return g; },
  steel_girder(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, w = o.w || 0.7, h = o.h || 1.6;
    beam(g, M.STEEL, iShape(w, h, 0.6), L, h / 2); return g; },
  composite_girder(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, bw = o.w || 2.4, h = o.h || 1.6, withDeck = o.deck !== false;
    beam(g, M.STEEL, boxCellShape(bw, h, true), L, h / 2);               // STEEL BOX (trapezoidal, dark) — the composite girder is a box type
    if (withDeck) {
      const dW = bw * 1.5; box(g, M.DECK, L, 0.3, dW, 0, h + 0.15, 0);   // concrete deck slab cast on top
      for (let x = -L / 2 + 0.5; x < L / 2; x += 0.7) for (const z of [dW / 2 - 0.18, -(dW / 2 - 0.18)]) cyl(g, M.RAIL, 0.035, 0.035, 0.4, x, h + 0.3 + 0.2, z, 6); // projecting rebar / shear studs
    }
    return g; },
  box_girder(M, o = {}) { const g = new THREE.Group(), W = o.W || 8, h = o.h || 2.6, L = o.L || 12;
    const me = sh(new THREE.Mesh(extrudeX(boxGirderShape(W, h, o.twin ? 2 : 1), L), M.CONC)); g.add(me);  // wide cantilever deck + rectangular cell(s)
    return g; },
  owg(M, o = {}) { const g = new THREE.Group(); truss(g, M, o.L || 16, o.W || 5, o.H || 3.8); return g; },
  cable_stayed(M, o = {}) { const g = new THREE.Group(), L = o.L || 44, W = o.W || 9, deckT = 0.7, towerH = o.towerH || L * 0.5;
    box(g, M.DECK, L, deckT, W, 0, deckT / 2, 0);                              // deck
    const baseY = deckT, ptop = baseY + towerH;
    for (const z of [W * 0.34, -W * 0.34]) strut(g, M.PIER, new THREE.Vector3(0, baseY, z), new THREE.Vector3(0, ptop, 0), 0.45);  // A-frame pylon legs
    box(g, M.PIER, 1.2, 1.3, W * 0.82, 0, ptop + 0.2, 0);                      // pylon top crossbeam
    const top = new THREE.Vector3(0, ptop + 0.1, 0), n = 7;
    for (const s of [1, -1]) for (let i = 1; i <= n; i++) { const ax = s * (L / 2 - 1) * (i / n); for (const z of [W / 2 - 0.5, -(W / 2 - 0.5)]) strut(g, M.STEEL, top, new THREE.Vector3(ax, baseY + deckT, z), 0.05); }  // fan cables both sides, two planes
    return g; },
  deck_slab(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, W = o.W || 8, h = o.h || 0.28;
    box(g, M.DECK, L, h, W, 0, h / 2, 0); return g; },
  diaphragm(M, o = {}) { const g = new THREE.Group(), w = o.w || 3, h = o.h || 1.2, t = o.t || 0.25;
    const w2 = w / 2, S = new THREE.Shape(); S.moveTo(-w2, 0); S.lineTo(w2, 0); S.lineTo(w2, h); S.lineTo(-w2, h); S.closePath();
    const iw = w2 * 0.6, ih = h * 0.5, y0 = h * 0.28, ho = new THREE.Path(); ho.moveTo(-iw, y0); ho.lineTo(iw, y0); ho.lineTo(iw, y0 + ih); ho.lineTo(-iw, y0 + ih); ho.closePath(); S.holes.push(ho);
    const ge = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }); ge.translate(0, 0, -t / 2); ge.rotateY(Math.PI / 2);
    g.add(sh(new THREE.Mesh(ge, M.CONC))); return g; },

  // DECK FURNITURE
  track(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, W = o.W || 5, bh = 0.5, topW = Math.max(2.4, W - 1.4);
    const S = new THREE.Shape(); S.moveTo(-W / 2, 0); S.lineTo(W / 2, 0); S.lineTo(topW / 2, bh); S.lineTo(-topW / 2, bh); S.closePath();
    const ge = new THREE.ExtrudeGeometry(S, { depth: L, bevelEnabled: false }); ge.translate(0, 0, -L / 2); ge.rotateY(Math.PI / 2);
    g.add(sh(new THREE.Mesh(ge, M.BALL)));
    for (let x = -L / 2 + 0.5; x < L / 2; x += 0.65) box(g, M.SLEEP, 0.24, 0.18, Math.min(W - 0.8, 2.7), x, bh + 0.09, 0);
    for (const z of [GAUGE / 2, -GAUGE / 2]) box(g, M.RAIL, L, 0.14, 0.12, 0, bh + 0.26, z);
    return g; },
  ballast(M, o = {}) { const g = new THREE.Group(), L = o.L || 12, W = o.W || 5, bh = 0.5, topW = Math.max(2.4, W - 1.4);
    const S = new THREE.Shape(); S.moveTo(-W / 2, 0); S.lineTo(W / 2, 0); S.lineTo(topW / 2, bh); S.lineTo(-topW / 2, bh); S.closePath();
    const ge = new THREE.ExtrudeGeometry(S, { depth: L, bevelEnabled: false }); ge.translate(0, 0, -L / 2); ge.rotateY(Math.PI / 2);
    g.add(sh(new THREE.Mesh(ge, M.BALL))); return g; },
  parapet(M, o = {}) { const g = new THREE.Group(), L = o.L || 12;
    box(g, M.DECK, L, 0.5, 0.4, 0, 0.25, 0);
    box(g, M.STEEL, L, 0.08, 0.1, 0, 1.3, 0); box(g, M.STEEL, L, 0.08, 0.1, 0, 0.95, 0);
    for (let x = -L / 2 + 0.4; x < L / 2; x += 1.4) box(g, M.STEEL, 0.1, 1.0, 0.1, x, 0.85, 0);
    return g; },

  // BOX CULVERT
  rcc_box(M, o = {}) { return culvert(M, o.cells || 1, o); },
  rcc_twin_box(M, o = {}) { return culvert(M, 2, o); },
  box_slab(M, o = {}) { return culvert(M, o.cells || 1, { ...o, plusSlab: true }); },
  hume_pipe(M, o = {}) { const g = new THREE.Group(), r = o.r || 1.2, len = o.len || 10, t = r * 0.2, cy = r + 0.25;
    const ge = new THREE.ExtrudeGeometry(pipeShape(r, r - t), { depth: len, bevelEnabled: false }); ge.translate(0, 0, -len / 2); ge.rotateY(Math.PI / 2);
    const pipe = sh(new THREE.Mesh(ge, M.CONC)); pipe.position.y = cy; g.add(pipe);                  // circular spun pipe (hollow)
    box(g, M.PIER, len + 1.6, 0.3, r * 3.2, 0, 0.15, 0);                                              // apron / bed
    for (const s of [1, -1]) { const HW = r * 3.2, HH = cy + r + 0.6;                                 // headwall with circular opening, each end
      const he = new THREE.ExtrudeGeometry(headwallShape(HW, HH, r * 1.05, cy), { depth: 0.45, bevelEnabled: false }); he.translate(0, 0, -0.225); he.rotateY(Math.PI / 2);
      const hw = sh(new THREE.Mesh(he, M.PIER)); hw.position.x = s * (len / 2 + 0.1); g.add(hw); }
    return g; },

  // ── RCC box COMPONENTS (colour-codeable via o.mat; o.cells 1 or 2; same frame so they assemble) ──
  box_open_foundation(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.PIER, D = boxDims(o);
    box(g, m, D.len + 2 * D.apron + 0.6, 0.45, D.OW + 1.6, 0, -0.225, 0); return g; },                  // raft under box + reaches under the return walls
  box_bottom(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o);
    box(g, m, D.len + 2 * D.apron, D.wallT, D.OW, 0, D.wallT / 2, 0); return g; },                       // bottom slab ONLY (the bottom haunches are now their own part: box_bottom_haunch)
  box_bottom_haunch(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o);        // bottom haunch = the side-wall ends reassigned from the wall + the 45deg fillets
    for (const s of [-1, 1]) box(g, m, D.len, D.haunch, D.wallT, 0, D.wallT + D.haunch / 2, s * (D.OW / 2 - D.wallT / 2));   // the lower wall-end blocks cut from the side walls (no gap)
    for (let i = 0; i < D.cells; i++) { const cx = D.cellX(i);                                          // bottom haunches per cell -> coloured by 'Bottom Haunch' progress
      g.add(haunchPrism(m, D.len, D.haunch, cx - D.cw / 2, D.wallT, +1, +1));
      g.add(haunchPrism(m, D.len, D.haunch, cx + D.cw / 2, D.wallT, -1, +1)); } return g; },
  box_side_wall(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o);
    const wh = Math.max(0.1, D.ch - 2 * D.haunch);                                                       // CUT by the bottom+top haunch so those corner zones belong to the haunch parts, not the wall
    for (const s of [-1, 1]) box(g, m, D.len, wh, D.wallT, 0, D.wallT + D.ch / 2, s * (D.OW / 2 - D.wallT / 2)); return g; },  // outer side walls 1 & 2 (clear-height only)
  box_mid_wall(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o);
    const wh = Math.max(0.1, D.ch - 2 * D.haunch);                                                       // same cut for the middle partition wall
    for (let i = 1; i < D.cells; i++) box(g, m, D.len, wh, D.wallT, 0, D.wallT + D.ch / 2, D.cellX(i) - D.cw / 2 - D.wallT / 2); return g; },  // central partition wall (double box)
  box_top_haunch(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o), yT = D.wallT + D.ch;
    for (const s of [-1, 1]) box(g, m, D.len, D.haunch, D.wallT, 0, yT - D.haunch / 2, s * (D.OW / 2 - D.wallT / 2));   // the upper wall-end blocks cut from the side walls (no gap)
    for (let i = 0; i < D.cells; i++) { const cx = D.cellX(i);                                          // top haunches per cell
      g.add(haunchPrism(m, D.len, D.haunch, cx - D.cw / 2, yT, +1, -1));
      g.add(haunchPrism(m, D.len, D.haunch, cx + D.cw / 2, yT, -1, -1)); } return g; },
  box_top_slab(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.CONC, D = boxDims(o);
    box(g, m, D.len, D.wallT, D.OW, 0, D.wallT + D.ch + D.wallT / 2, 0); return g; },                    // top slab
  // RETURN walls — turn 90° to the box: run ACROSS (perpendicular) at each opening, sticking out sideways
  // RETURN wall — the BASE under each wing: a low strip splayed out with the wing, plus a small 90° nib at the far end
  box_return_wall(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.PIER, D = boxDims(o), rl = D.OH, baseH = 0.7, t = 0.4;
    const nib = (o.nib != null ? o.nib : 1), nibH = o.nibH || 1.6, nibLen = o.nibLen || 1.6;
    const dirs = o.nibDirs || [1, 1, -1, -1];    // baked per-corner tip dirs (from part builder)
    let i = 0;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const holder = new THREE.Group();
      box(holder, m, rl, baseH, t, rl / 2, baseH / 2, 0);          // low base strip under the wing (runs outward)
      const dir = (dirs[i] != null ? dirs[i] : -1); i++;
      if (nib) box(holder, m, t, nibH, nibLen, rl, nibH / 2, dir * sz * nibLen / 2);   // 90° tip; each corner in/out independently
      holder.position.set(sx * D.len / 2, 0, sz * (D.OW / 2)); holder.rotation.y = (sx > 0 ? 0 : Math.PI) + (-sx * sz * 0.7); g.add(holder);
    }
    return g; },
  // WING walls — SPLAYED panels flaring outward from each corner (retain the approach fill)
  box_wing_wall(M, o = {}) { const g = new THREE.Group(), m = o.mat || M.PIER, D = boxDims(o), rl = D.OH, h = D.OH * 0.9, t = 0.4;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const S = new THREE.Shape(); S.moveTo(0, 0); S.lineTo(rl, 0); S.lineTo(rl, 1.6); S.lineTo(0, h); S.closePath();   // wing END height = tip height (1.6), so they meet
      const ge = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }); ge.translate(0, 0, -t / 2);
      const holder = new THREE.Group(); holder.add(sh(new THREE.Mesh(ge, m)));
      holder.position.set(sx * D.len / 2, 0, sz * (D.OW / 2)); holder.rotation.y = (sx > 0 ? 0 : Math.PI) + (-sx * sz * 0.7); g.add(holder);
    }
    return g; },
  box_assembled(M, o = {}) { const g = new THREE.Group(), c = o.colors || { found: M.PIER, bottom: M.CONC, side: M.CONC, mid: M.CONC, topHaunch: M.CONC, topSlab: M.CONC, returnWall: M.PIER };
    g.add(PART_SHAPES.box_open_foundation(M, { ...o, mat: c.found }));
    g.add(PART_SHAPES.box_bottom(M, { ...o, mat: c.bottom }));
    g.add(PART_SHAPES.box_bottom_haunch(M, { ...o, mat: c.bottomHaunch || c.bottom }));
    g.add(PART_SHAPES.box_side_wall(M, { ...o, mat: c.side }));
    g.add(PART_SHAPES.box_mid_wall(M, { ...o, mat: c.mid }));
    g.add(PART_SHAPES.box_top_haunch(M, { ...o, mat: c.topHaunch }));
    g.add(PART_SHAPES.box_top_slab(M, { ...o, mat: c.topSlab }));
    g.add(PART_SHAPES.box_return_wall(M, { ...o, mat: c.returnWall }));
    return g; },
};

// build by role name (used by the combiner placeholders)
export function partShape(role, M, o) { const f = PART_SHAPES[role]; return f ? f(M, o) : null; }
