// bridge-real.js — parametric REALISTIC bridge builder.
// Consumes the same config the form already produces (meta, supports[], spans[])
// and assembles a photoreal-ish model: real section profiles, PBR concrete/steel,
// tall lifted piers + foundations, per-span superstructure, ballasted deck.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function makeMaterials() {
  return {
    STEEL: new THREE.MeshStandardMaterial({ color: 0x99a1ad, metalness: 0.92, roughness: 0.43 }),
    CONC:  new THREE.MeshStandardMaterial({ color: 0xc7cdd4, metalness: 0.02, roughness: 0.93 }),
    PIER:  new THREE.MeshStandardMaterial({ color: 0xc2c8d0, metalness: 0.02, roughness: 0.95 }),
    CAP:   new THREE.MeshStandardMaterial({ color: 0xb4bac3, metalness: 0.02, roughness: 0.9 }),
    DECK:  new THREE.MeshStandardMaterial({ color: 0xbcc2cb, metalness: 0.02, roughness: 0.92 }),
    BALL:  new THREE.MeshStandardMaterial({ color: 0x6d7176, roughness: 1.0 }),
    RAIL:  new THREE.MeshStandardMaterial({ color: 0x5a6473, metalness: 0.85, roughness: 0.45 }),
    SLEEP: new THREE.MeshStandardMaterial({ color: 0xb6b0a2, roughness: 0.95 }),
    BEAR:  new THREE.MeshStandardMaterial({ color: 0x3f4753, metalness: 0.7, roughness: 0.5 }),
  };
}

const GAUGE = 1.676;
const box = (g, m, w, h, d, x, y, z, ry) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); if (ry) me.rotation.y = ry; me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
const cyl = (g, m, r, h, x, y, z, seg) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 18), m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };

// ── section profiles extruded along the span (world X) ──
function extrudeX(shape, len) { const ge = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 }); ge.translate(0, 0, -len / 2); ge.rotateY(Math.PI / 2); ge.computeVertexNormals(); return ge; }
function iShape(W, H, webF) { const tf = H * 0.15, tw = Math.max(0.06, W * 0.22 * (webF || 1)), w2 = W / 2, h2 = H / 2, t2 = tw / 2, S = new THREE.Shape();
  S.moveTo(-w2,-h2);S.lineTo(w2,-h2);S.lineTo(w2,-h2+tf);S.lineTo(t2,-h2+tf);S.lineTo(t2,h2-tf);S.lineTo(w2,h2-tf);S.lineTo(w2,h2);S.lineTo(-w2,h2);S.lineTo(-w2,h2-tf);S.lineTo(-t2,h2-tf);S.lineTo(-t2,-h2+tf);S.lineTo(-w2,-h2+tf);S.closePath(); return S; }
function bulbShape(W, H) { const h2=H/2, bw2=W/2, tw2=W*0.33, t2=W*0.17, tb=H*0.22, tt=H*0.12, neck=H*0.1, S=new THREE.Shape();
  S.moveTo(-bw2,-h2);S.lineTo(bw2,-h2);S.lineTo(bw2,-h2+tb);S.lineTo(t2,-h2+tb+neck);S.lineTo(t2,h2-tt);S.lineTo(tw2,h2-tt);S.lineTo(tw2,h2);S.lineTo(-tw2,h2);S.lineTo(-tw2,h2-tt);S.lineTo(-t2,h2-tt);S.lineTo(-t2,-h2+tb+neck);S.lineTo(-bw2,-h2+tb);S.closePath(); return S; }
function boxCellShape(W, H, trapez) { const w2=W/2,h2=H/2,inset=trapez?W*0.16:0,t=Math.min(W,H)*0.16,S=new THREE.Shape();
  S.moveTo(-w2,-h2);S.lineTo(w2,-h2);S.lineTo(w2-inset,h2);S.lineTo(-w2+inset,h2);S.closePath();
  const iw=w2-t,ih=h2-t,ii=inset*0.6,ho=new THREE.Path(); ho.moveTo(-iw,-ih);ho.lineTo(iw,-ih);ho.lineTo(iw-ii,ih);ho.lineTo(-iw+ii,ih);ho.closePath(); S.holes.push(ho); return S; }
function beam(g, mat, shape, len, x, y, z) { const me = new THREE.Mesh(extrudeX(shape, len), mat); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; g.add(me); }

// ── ballasted deck (ballast + sleepers + rails + parapets) over a span ──
function addDeck(g, M, a, b, W, deckY, lines) {
  const L = b - a, cx = (a + b) / 2;
  box(g, M.BALL, L - 0.4, 0.4, W - 2.0, cx, deckY + 0.2, 0);
  for (let x = a + 0.6; x < b; x += 0.65) box(g, M.SLEEP, 0.24, 0.2, Math.min(W - 1, 2.7), x, deckY + 0.5, 0);
  const tracks = lines === 2 ? [-2.2, 2.2] : [0];
  tracks.forEach(tz => { box(g, M.RAIL, L, 0.14, 0.12, cx, deckY + 0.68, tz + GAUGE / 2); box(g, M.RAIL, L, 0.14, 0.12, cx, deckY + 0.68, tz - GAUGE / 2); });
  for (const z of [W / 2 - 0.16, -(W / 2 - 0.16)]) box(g, M.DECK, L, 1.0, 0.3, cx, deckY + 0.5, z);
}

// ── superstructure per span; returns nothing, builds in place ──
function buildSpan(g, M, sp, a, b, Y0, W) {
  const L = b - a, cx = (a + b) / 2, kind = sp.memberKind || 'pscSlab';
  const nG = Math.max(1, (sp.members || []).length || 5);
  const SLABT = 0.28;

  if (kind === 'owg') {                                   // steel through-truss, deck at bottom
    truss(g, M, a, b, 4.4, W, Y0); addDeck(g, M, a, b, W, Y0, sp.lines); return;
  }
  if (kind === 'boxGirder' || kind === 'rccBoxGirder') {  // hollow box, deck on top
    const H = 2.4; const me = new THREE.Mesh(extrudeX(boxCellShape(W * 0.92, H, kind === 'boxGirder'), L - 0.3), M.CONC);
    me.position.set(cx, Y0 + H / 2, 0); me.castShadow = me.receiveShadow = true; g.add(me);
    addDeck(g, M, a, b, W, Y0 + H, sp.lines); return;
  }
  // girders + deck slab (slab / psc / steel / I / composite)
  const slab = (kind === 'pscSlab' || kind === 'rccSlab');
  const steel = (kind === 'iGirder' || kind === 'steelGirder' || kind === 'compositeGirder');
  const GD = slab ? 0.85 : 1.5;
  const pitch = W / nG;
  const zs = Array.from({ length: nG }, (_, j) => -W / 2 + pitch / 2 + j * pitch);
  zs.forEach(z => {
    if (slab) box(g, M.CONC, L - 0.3, GD, pitch - 0.12, cx, Y0 + GD / 2, z);       // slab plank
    else beam(g, steel ? M.STEEL : M.CONC, steel ? iShape(pitch * 0.5, GD, kind === 'steelGirder' ? 0.6 : 1) : bulbShape(pitch * 0.62, GD), L - 0.3, cx, Y0 + GD / 2, z);
  });
  if (!slab) for (const dx of [a + 0.9, cx, b - 0.9]) for (let j = 0; j < nG - 1; j++) box(g, steel ? M.STEEL : M.CONC, 0.25, GD * 0.6, pitch - 0.3, dx, Y0 + GD * 0.5, (zs[j] + zs[j + 1]) / 2);
  box(g, M.DECK, L, SLABT, W, cx, Y0 + GD + SLABT / 2, 0);                          // RCC deck slab
  // bearings
  for (const ex of [a + 0.5, b - 0.5]) zs.forEach(z => box(g, M.BEAR, 0.5, 0.3, pitch * 0.7, ex, Y0 - 0.18, z));
  addDeck(g, M, a, b, W, Y0 + GD + SLABT, sp.lines);
}

// ── Warren through-truss (two trusses + bottom deck + top bracing, raked ends) ──
function truss(g, M, a, b, H, W, Y0) {
  const L = b - a, N = Math.max(4, Math.round(L / 3.5)), pL = L / N, zc = W / 2;
  const t = 0.18, tThk = 0.4, bx = i => a + i * pL, tI = i => Math.min(Math.max(i, 1), N - 1), geos = [];
  const seg = (w, h, x, y, z, ang) => { const bb = new THREE.BoxGeometry(w, h, tThk); if (ang) bb.rotateZ(ang); bb.translate(x, y + Y0, z); geos.push(bb); };
  const dl = Math.sqrt(pL * pL + H * H), ang = Math.atan2(H, pL);
  for (const z of [zc, -zc]) {
    seg(L, t, a + L / 2, 0, z);                                   // bottom chord (full)
    const tA = bx(1), tB = bx(N - 1); seg(tB - tA, t, (tA + tB) / 2, H, z);   // top chord (interior → raked ends)
    for (let i = 1; i <= N - 1; i++) seg(t, H, bx(i), H / 2, z);  // verticals
    for (let k = 0; k < N; k++) {                                 // diagonals + raked end posts
      const end = (k === 0 || k === N - 1), th = end ? 0.5 : t;
      const x0 = k % 2 === 0 ? bx(k) : bx(tI(k));
      const x1 = k % 2 === 0 ? bx(tI(k + 1)) : bx(k + 1);
      seg(dl, th, (x0 + x1) / 2, H / 2, z, k % 2 === 0 ? ang : -ang);
    }
  }
  for (let i = 1; i <= N - 1; i++) { const cb = new THREE.BoxGeometry(t, t, W); cb.translate(bx(i), H + Y0, 0); geos.push(cb); }  // top struts
  const tr = new THREE.Mesh(mergeGeometries(geos, false), M.STEEL); tr.castShadow = tr.receiveShadow = true; g.add(tr);
  box(g, M.DECK, L, 0.4, W - 0.3, a + L / 2, Y0 + 0.2, 0);        // deck plate at bottom chord
}

// ── support: foundation + lifted shaft + cap (pier) or wall (abutment) ──
function buildSupport(g, M, sup, x, end, Y0, W) {
  const f = sup.foundation || {}; const ft = f.type || 'Pile Foundation';
  const nPiles = (f.piles || []).length, nLifts = Math.max(1, (sup.lifts || []).length || 3);
  let base = 1.3;
  if (ft === 'Pile Foundation') {
    box(g, M.PIER, end ? 7 : 5.5, 1.3, W + 3, x, 0.65, 0);                       // pile cap
    const cols = 2, rows = Math.ceil(Math.max(1, nPiles) / cols);
    for (let p = 0; p < nPiles; p++) { const r = Math.floor(p / cols), c = p % cols;
      cyl(g, M.PIER, 0.35, 3, x + (c - 0.5) * 1.8, -0.8, (r - (rows - 1) / 2) * 2, 12); }
  } else if (ft === 'Open Foundation') { box(g, M.PIER, end ? 7.5 : 6, 1.6, W + 3.5, x, 0.8, 0); base = 1.6; }
  else { cyl(g, M.PIER, 2.6, 3.2, x, 1.6, 0, 26); box(g, M.PIER, 5, 1.2, W + 2, x, 3.4, 0); base = 4.0; }  // well

  const capH = 1.1, shaftTop = Y0 - capH, segH = (shaftTop - base) / nLifts;
  for (let l = 0; l < nLifts; l++) {
    const w = end ? 6.5 : 3.0, d = end ? W + 1.2 : 3.4;
    box(g, M.PIER, w, segH - 0.06, d, x, base + l * segH + segH / 2, 0);          // lift segment
  }
  box(g, M.CAP, end ? 5.4 : 3.4, capH, W + 1.4, x, shaftTop + capH / 2, 0);       // cap / crosshead
}

// ── RCC box culvert (single / twin / +slab) ──
function buildCulvert(g, M, cells, plusSlab) {
  const len = 16, cellW = 6, clearH = 5, th = 0.6, raft = 0.8;
  const totalW = cells * cellW + (cells + 1) * th;
  box(g, M.CONC, len, raft, totalW + 0.8, 0, raft / 2, 0);                         // raft
  for (let c = 0; c <= cells; c++) { const z = -totalW / 2 + th / 2 + c * (cellW + th); box(g, M.CONC, len, clearH, th, 0, raft + clearH / 2, z); }
  box(g, M.CONC, len, 0.7, totalW, 0, raft + clearH + 0.35, 0);                    // top slab
  box(g, M.DECK, len, 0.12, totalW, 0, raft + clearH + 0.76, 0);                   // wearing coat
  if (plusSlab) box(g, M.DECK, len + 2, 0.5, totalW + 1, 0, raft + clearH + 1.4, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.CONC, 0.5, 3, 6, sx * (len / 2 + 0.3), 1.5 + raft, sz * (totalW / 2 - 3), 0); // wing walls
  return { len: len + 14, W: totalW, height: clearH + 3 };
}

// ── main entry: build the whole bridge from a config ──
export function buildRealisticBridge(config, M) {
  const g = new THREE.Group();
  const meta = config.meta || {};
  if (config.box || meta.family === 'box') {
    const cells = (config.box && config.box.cells) || (/twin/i.test(meta.type) ? 2 : 1);
    const b = buildCulvert(g, M, cells, /\+ ?slab/i.test(meta.type || ''));
    return { group: g, bounds: { len: b.len, W: b.W, height: b.height, mid: 0 } };
  }
  const supports = config.supports || [], spans = config.spans || [];
  const lines = meta.lines === 2 ? 2 : 1;
  const W = lines === 2 ? 11 : 8, Y0 = 11;
  const xs = []; let x = 0;
  for (let i = 0; i < supports.length; i++) { if (i > 0) x += (spans[i - 1] && spans[i - 1].length) || 24; xs.push(x); }
  const mid = (xs[0] + xs[xs.length - 1]) / 2;
  supports.forEach((sup, i) => buildSupport(g, M, sup, xs[i] - mid, i === 0 || i === supports.length - 1, Y0, W));
  spans.forEach((sp, i) => buildSpan(g, M, { ...sp, lines }, xs[i] - mid, xs[i + 1] - mid, Y0, W));
  return { group: g, bounds: { len: (xs[xs.length - 1] - xs[0]) || 30, W, height: Y0 + 7, mid: 0 } };
}
