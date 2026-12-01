import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// bridge3d/parts.js
// ════════════════════════════════════════════════════════════════
//  THE SHAPE LIBRARY.
//  One builder per structural part kind. Each builder knows its
//  primitive (box / cylinder / torus / sprite) and any special
//  rendering; it does NOT know layout — the assembler passes in the
//  resolved position, state and dimensions. Most parts route through
//  infra.addElement, so they inherit status colouring, edges and
//  click-targets for free.
//
//  Builder signature:  build(group, spec, ctx)
//    spec : { position, state, delayed, userData, ...dimension scalars }
//    ctx  : { infra, interactive }
// ════════════════════════════════════════════════════════════════

// Generic box element via addElement (done = filled, in-progress = active,
// pending = outline + invisible click target).
function addBox(group, w, h, d, spec, ctx) {
  const geo = ctx.infra.cachedBox(w, h, d);
  ctx.infra.addElement(group, geo, spec.position, spec.state, spec.delayed, spec.userData, ctx.interactive);
}
function addCyl(group, r, h, segs, spec, ctx) {
  const geo = ctx.infra.cachedCyl(r, r, h, segs);
  ctx.infra.addElement(group, geo, spec.position, spec.state, spec.delayed, spec.userData, ctx.interactive);
}

// ── Cross-section helpers ───────────────────────────────────────────────
// Build a cross-section Shape (in the deck-width × height plane) and extrude
// it along the span length (world X), centred — so it gets one geometry that
// addElement can colour/edge/click like any other element.
function profileExtrude(THREE, shape, length) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -length / 2);   // centre along extrude axis
  geo.rotateY(Math.PI / 2);           // extrude axis Z → world X (length)
  geo.computeVertexNormals();
  return geo;
}
function addProfile(group, shape, length, spec, ctx) {
  ctx.infra.addElement(group, profileExtrude(ctx.infra.THREE, shape, length), spec.position, spec.state, spec.delayed, spec.userData, ctx.interactive);
}
function addGeo(group, geo, spec, ctx) {
  ctx.infra.addElement(group, geo, spec.position, spec.state, spec.delayed, spec.userData, ctx.interactive);
}
// I-section (top + bottom flange, vertical web). webFactor < 1 ⇒ slenderer web.
function iShape(THREE, W, H, webFactor) {
  const tf = Math.max(0.10, H * 0.16), tw = Math.max(0.06, W * 0.22 * (webFactor || 1));
  const w2 = W / 2, h2 = H / 2, t2 = tw / 2, s = new THREE.Shape();
  s.moveTo(-w2, -h2); s.lineTo(w2, -h2); s.lineTo(w2, -h2 + tf); s.lineTo(t2, -h2 + tf);
  s.lineTo(t2, h2 - tf); s.lineTo(w2, h2 - tf); s.lineTo(w2, h2); s.lineTo(-w2, h2);
  s.lineTo(-w2, h2 - tf); s.lineTo(-t2, h2 - tf); s.lineTo(-t2, -h2 + tf); s.lineTo(-w2, -h2 + tf);
  s.closePath(); return s;
}
// Precast PSC bulb-tee: wide bottom bulb, slim top flange, tapered web.
function pscShape(THREE, W, H) {
  const h2 = H / 2, bw2 = W / 2, tw2 = W * 0.33, t2 = W * 0.17, tb = H * 0.22, tt = H * 0.12, neck = H * 0.08, s = new THREE.Shape();
  s.moveTo(-bw2, -h2); s.lineTo(bw2, -h2); s.lineTo(bw2, -h2 + tb); s.lineTo(t2, -h2 + tb + neck);
  s.lineTo(t2, h2 - tt); s.lineTo(tw2, h2 - tt); s.lineTo(tw2, h2); s.lineTo(-tw2, h2);
  s.lineTo(-tw2, h2 - tt); s.lineTo(-t2, h2 - tt); s.lineTo(-t2, -h2 + tb + neck); s.lineTo(-bw2, -h2 + tb);
  s.closePath(); return s;
}
// Hollow box section. trapez ⇒ narrower top (box-girder); else rectangular.
function boxShape(THREE, W, H, trapez) {
  const w2 = W / 2, h2 = H / 2, inset = trapez ? W * 0.16 : 0, t = Math.min(W, H) * 0.16, s = new THREE.Shape();
  s.moveTo(-w2, -h2); s.lineTo(w2, -h2); s.lineTo(w2 - inset, h2); s.lineTo(-w2 + inset, h2); s.closePath();
  const iw = w2 - t, ih = h2 - t, ii = inset * 0.6, hole = new THREE.Path();
  hole.moveTo(-iw, -ih); hole.lineTo(iw, -ih); hole.lineTo(iw - ii, ih); hole.lineTo(-iw + ii, ih); hole.closePath();
  s.holes.push(hole); return s;
}
// Open-web steel THROUGH-truss unit: two Warren trusses (one each side), the
// deck at the bottom chord, and top lateral bracing — train runs between them.
// L = span length (x), H = truss height (y), W = full deck width (z).
function trussGeo(THREE, L, H, W) {
  const t = 0.18, h2 = H / 2, tThk = 0.4, zside = W / 2 - tThk / 2, g = [];
  const panels = Math.max(4, Math.round(L / 3)), px = L / panels;
  const dl = Math.sqrt(px * px + H * H), ang = Math.atan2(H, px);
  function truss(z) {
    const add = (w, h, x, y, a) => { const b = new THREE.BoxGeometry(w, h, tThk); if (a) b.rotateZ(a); b.translate(x, y, z); g.push(b); };
    add(L, t, 0, h2); add(L, t, 0, -h2);                              // top + bottom chord
    for (let i = 0; i <= panels; i++) add(t, H, -L / 2 + i * px, 0);  // verticals
    for (let i = 0; i < panels; i++) add(dl, t, -L / 2 + i * px + px / 2, 0, (i % 2 ? -1 : 1) * ang); // W-diagonals
  }
  truss(zside); truss(-zside);                                         // two main trusses
  const deck = new THREE.BoxGeometry(L, 0.4, W - 0.2); deck.translate(0, -h2 + 0.2, 0); g.push(deck); // bottom deck
  for (let i = 0; i <= panels; i += 2) { const cb = new THREE.BoxGeometry(t, t, W - tThk); cb.translate(-L / 2 + i * px, h2, 0); g.push(cb); } // top bracing
  const merged = mergeGeometries(g, false); g.forEach(x => x.dispose()); return merged;
}

export const PARTS = {
  // ── Foundation pile (cylinder) ──
  pile(group, spec, ctx) {
    const geo = ctx.infra.cachedCyl(spec.r, spec.r, spec.h, spec.segs);
    ctx.infra.addElement(group, geo, spec.position, spec.state, spec.delayed, spec.userData, ctx.interactive);
  },

  // ── PCC pad under the pile cap — only shown once done (no pending state) ──
  pcc(group, spec, ctx) {
    if (spec.state !== 'done') return;
    const geo = ctx.infra.cachedBox(spec.w, spec.h, spec.d);
    const m = ctx.infra.filledMesh(geo);
    m.position.set(...spec.position);
    m.userData = spec.userData;
    group.add(m);
    ctx.interactive.push(m);
  },

  pileCap(group, spec, ctx)     { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  wallLift(group, spec, ctx)    { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  abutmentCap(group, spec, ctx) { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  dirtWall(group, spec, ctx)    { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  returnWall(group, spec, ctx)  { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  // PSC slab: w = length along the span (x), d = slab width across deck (z)
  pscSlab(group, spec, ctx)     { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },

  // ── Bearing / Pedestal on top of the cap (a tracked component in the PMIS) ──
  bearing(group, spec, ctx) {
    const { THREE } = ctx.infra;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, spec.d),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.4 })
    );
    m.position.set(...spec.position);
    m.castShadow = true;
    m.userData = spec.userData || { kind: 'aux', element: spec.element || 'Bearing/Pedestal' };
    group.add(m);
    if (spec.interactive) ctx.interactive.push(m);   // clickable + filterable
  },

  // ── Top coat (coal tar + paint) — tri-state, dark when done ──
  topCoat(group, spec, ctx) {
    const { THREE, cachedBox, filledMesh, makeEdge, PENDING_MAT } = ctx.infra;
    const geo = cachedBox(spec.w, spec.h, spec.d);
    if (spec.state === 'done') {
      // Translucent wearing coat / paint so the deck reads through it.
      const tar = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ctx.infra.PALETTE.ACTUAL, roughness: 0.7, transparent: true, opacity: 0.45, depthWrite: false }));
      tar.position.set(...spec.position);
      tar.receiveShadow = true;
      tar.userData = { ...spec.userData, state: 'done' };
      group.add(tar);
      ctx.interactive.push(tar);
    } else if (spec.state === 'in-progress') {
      const tar = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ctx.infra.PALETTE.ACTIVE, emissive: ctx.infra.PALETTE.ACTIVE, emissiveIntensity: 0.15, transparent: true, opacity: 0.4, depthWrite: false }));
      tar.position.set(...spec.position);
      tar.userData = { ...spec.userData, state: 'in-progress' };
      group.add(tar);
      ctx.interactive.push(tar);
    } else {
      const edge = makeEdge(geo, PENDING_MAT);
      edge.position.set(...spec.position);
      edge.userData = { element: spec.userData.element };
      group.add(edge);
      const click = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
      click.position.set(...spec.position);
      click.userData = { ...spec.userData, state: 'pending' };
      group.add(click);
      ctx.interactive.push(click);
    }
  },

  // ── Orange "delayed" ring at the base of a support ──
  delayedRing(group, spec, ctx) {
    const { THREE, PALETTE } = ctx.infra;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, 0.08, 8, 40),
      new THREE.MeshStandardMaterial({ color: PALETTE.DELAYED, emissive: PALETTE.DELAYED, emissiveIntensity: 0.15 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(...spec.position);
    group.add(ring);
  },

  // ── Floating support ID label (A1 / A2 / P1 …) ──
  idLabel(group, spec, ctx) {
    const lbl = ctx.infra.makeTextLabel(spec.text, { fontSize: 56, scaleH: 1.7 });
    lbl.position.set(...spec.position);
    group.add(lbl);
  },

  // ── Linear-family additions (piers, girders, alternate foundations) ──
  openFooting(group, spec, ctx) { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },   // spread footing (no piles)
  well(group, spec, ctx)        { addCyl(group, spec.r, spec.h, spec.segs, spec, ctx); }, // well/caisson foundation
  pierColumn(group, spec, ctx)  { addCyl(group, spec.r, spec.h, spec.segs, spec, ctx); }, // pier column
  pierCap(group, spec, ctx)     { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  girder(group, spec, ctx)      { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },    // generic beam (fallback)
  iGirder(group, spec, ctx)     { addProfile(group, iShape(ctx.infra.THREE, spec.d, spec.h, 1),    spec.w, spec, ctx); }, // steel I-section
  steelGirder(group, spec, ctx) { addProfile(group, iShape(ctx.infra.THREE, spec.d, spec.h, 0.6),  spec.w, spec, ctx); }, // slender steel plate girder
  pscGirder(group, spec, ctx)   { addProfile(group, pscShape(ctx.infra.THREE, spec.d, spec.h),     spec.w, spec, ctx); }, // precast PSC bulb-tee
  boxGirder(group, spec, ctx)   { addProfile(group, boxShape(ctx.infra.THREE, spec.d, spec.h, true),  spec.w, spec, ctx); }, // hollow trapezoidal box
  rccBoxGirder(group, spec, ctx){ addProfile(group, boxShape(ctx.infra.THREE, spec.d, spec.h, false), spec.w, spec, ctx); }, // hollow rectangular box
  deckSlab(group, spec, ctx)    { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },    // deck slab over girders
  owg(group, spec, ctx)         { addGeo(group, trussGeo(ctx.infra.THREE, spec.w, spec.h, spec.d), spec, ctx); }, // open-web steel truss

  // ── Generic shapes — box-culvert pieces + any fallback geometry ──
  box(group, spec, ctx)         { addBox(group, spec.w, spec.h, spec.d, spec, ctx); },
  cyl(group, spec, ctx)         { addCyl(group, spec.r, spec.h, spec.segs, spec, ctx); },
};

export function getPart(kind) {
  const p = PARTS[kind];
  if (!p) throw new Error(`Unknown part kind "${kind}"`);
  return p;
}
