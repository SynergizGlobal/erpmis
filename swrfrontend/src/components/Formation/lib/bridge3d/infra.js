// bridge3d/infra.js
// ════════════════════════════════════════════════════════════════
//  Generic three.js infrastructure — ported near-verbatim from
//  bridge-monitor-mockup.html. Geometry/edge/material/label caches +
//  addElement. NO bridge-specific logic lives here.
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export { THREE, LineSegments2, LineSegmentsGeometry, LineMaterial };

// ── PALETTE — status colour code ──
//   Blue   = Planned        Green = Actual
//   Grey   = Pending (outline)   Orange = Delay   White = Not in scope
export const PALETTE = {
  BG:       '#ffffff',
  PLANNED:  '#2563eb',   // blue
  ACTUAL:   '#16a34a',   // green
  PENDING:  '#cbd5e1',   // grey outline
  DELAY:    '#f97316',   // orange
  NOTSCOPE: '#ffffff',   // white (ghosted outline)
  // legacy aliases mapped onto the new code (used across modules):
  CONCRETE: '#16a34a',   // filled "done" = Actual (green)
  ACTIVE:   '#2563eb',   // "in-progress" = Planned (blue)
  DELAYED:  '#f97316',
  OUTLINE:  '#cbd5e1',
  EDGE:     '#475569',
  SOIL:     '#cdb89c',
  GRID_MAJ: '#cbd5e1',
  GRID_MIN: '#eef2f7',
};
const OUTLINE_PX_PENDING = 1.7;

// ════════════════════════════════════════════════════════════════
//  MATERIALS / OUTLINES
// ════════════════════════════════════════════════════════════════
// Filled-mesh material by status: actual=green, planned=blue, delay=orange.
function matFor(kind) {
  const c = kind === 'delay' ? PALETTE.DELAY
          : (kind === true || kind === 'planned') ? PALETTE.PLANNED
          : PALETTE.ACTUAL;                       // default = actual (done)
  const em = (kind === true || kind === 'planned' || kind === 'delay') ? 0.16 : 0.07;
  return new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.05, emissive: c, emissiveIntensity: em });
}
export function concreteMat() { return matFor('actual'); }    // legacy alias → green
export function activeMat()   { return matFor('planned'); }   // legacy alias → blue
export function filledMesh(geo, kind) {
  const m = new THREE.Mesh(geo, matFor(kind));
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Shared edge LineMaterials — one per status, recolored to the status code.
export const PENDING_MAT     = new LineMaterial({ color: new THREE.Color(PALETTE.PENDING), linewidth: OUTLINE_PX_PENDING, transparent: true, opacity: 0.9, depthTest: true });
export const DELAYED_MAT     = new LineMaterial({ color: new THREE.Color(PALETTE.DELAY),   linewidth: 2.4, transparent: true, opacity: 1.0, depthTest: true });
export const DONE_EDGE_MAT   = new LineMaterial({ color: new THREE.Color('#15803d'),       linewidth: 1.0, transparent: true, opacity: 0.7, depthTest: true });  // dark green (actual)
export const ACTIVE_EDGE_MAT = new LineMaterial({ color: new THREE.Color('#1e3a8a'),       linewidth: 1.2, transparent: true, opacity: 0.8, depthTest: true });  // dark blue (planned)
export const NOTSCOPE_MAT    = new LineMaterial({ color: new THREE.Color('#cbd5e1'),       linewidth: 0.8, transparent: true, opacity: 0.35, depthTest: true });  // ghost (not in scope)
export const lineMats = [PENDING_MAT, DELAYED_MAT, DONE_EDGE_MAT, ACTIVE_EDGE_MAT, NOTSCOPE_MAT];
lineMats.forEach(m => m.resolution.set(window.innerWidth, window.innerHeight));
export const SHARED_LINE_MATS = new Set(lineMats);

// Disposes per-rebuild materials, but never the shared line materials.
// Cached label textures are kept alive (only the sprite-material wrapper disposes).
export function disposeMaterial(m) {
  if (!m || SHARED_LINE_MATS.has(m)) return;
  m.dispose();
}

// ════════════════════════════════════════════════════════════════
//  GEOMETRY CACHE — every pile reuses one CylinderGeometry, etc.
// ════════════════════════════════════════════════════════════════
export const GEO_CACHE = new Map();
export const SHARED_GEOS = new Set();
export function cachedBox(w, h, d) {
  const key = `box|${w}|${h}|${d}`;
  let g = GEO_CACHE.get(key);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); GEO_CACHE.set(key, g); SHARED_GEOS.add(g); }
  return g;
}
export function cachedCyl(rt, rb, h, segs) {
  const key = `cyl|${rt}|${rb}|${h}|${segs}`;
  let g = GEO_CACHE.get(key);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, segs); GEO_CACHE.set(key, g); SHARED_GEOS.add(g); }
  return g;
}

// Cache edge positions by geometry — EdgesGeometry computed once per shape.
const EDGE_POS_CACHE = new WeakMap();
export function makeEdge(geo, mat) {
  let positions = EDGE_POS_CACHE.get(geo);
  if (!positions) {
    const eg = new THREE.EdgesGeometry(geo);
    positions = Array.from(eg.attributes.position.array);
    eg.dispose();
    EDGE_POS_CACHE.set(geo, positions);
  }
  const lsg = new LineSegmentsGeometry().setPositions(positions);
  return new LineSegments2(lsg, mat);
}

// ════════════════════════════════════════════════════════════════
//  LABEL SPRITES — cached by content+style so scrub rebuilds don't
//  re-upload identical labels to the GPU every tick.
// ════════════════════════════════════════════════════════════════
const LABEL_TEX_CACHE = new Map();
export function makeTextLabel(text, opts = {}) {
  const fontSize = opts.fontSize || 40;
  const color = opts.color || '#0f172a';
  const stroke = opts.stroke !== false ? (opts.stroke || 'rgba(255,255,255,0.95)') : null;
  const strokeW = opts.strokeW || 6;
  const key = `txt|${text}|${fontSize}|${color}|${stroke}|${strokeW}`;
  let cached = LABEL_TEX_CACHE.get(key);
  if (!cached) {
    const tmp = document.createElement('canvas').getContext('2d');
    tmp.font = `900 ${fontSize}px 'Segoe UI', Roboto, sans-serif`;
    const textW = Math.ceil(tmp.measureText(text).width);
    const cW = textW + strokeW * 2 + 8;
    const cH = fontSize + strokeW * 2 + 6;
    const c = document.createElement('canvas');
    c.width = cW; c.height = cH;
    const g = c.getContext('2d');
    g.font = `900 ${fontSize}px 'Segoe UI', Roboto, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) {
      g.lineWidth = strokeW; g.strokeStyle = stroke; g.lineJoin = 'round';
      g.strokeText(text, cW / 2, cH / 2);
    }
    g.fillStyle = color;
    g.fillText(text, cW / 2, cH / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    cached = { tex, ratio: cW / cH };
    LABEL_TEX_CACHE.set(key, cached);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cached.tex, depthWrite: false, transparent: true }));
  const scaleH = opts.scaleH || 1.2;
  sp.scale.set(scaleH * cached.ratio, scaleH, 1);
  return sp;
}

// ════════════════════════════════════════════════════════════════
//  addElement — filled mesh (if any) + EDGE always + pending click target
//  The `interactive` array is passed in (the viewer owns the current one).
// ════════════════════════════════════════════════════════════════
export function addElement(parent, geo, position, state, delayed, userData, interactive) {
  // Status-code names accepted directly, plus the legacy ones:
  //   actual/done = green, planned/in-progress = blue, pending = grey,
  //   delay (or delayed flag) = orange, not-in-scope = white ghost.
  if (state === 'actual') state = 'done';
  else if (state === 'planned') state = 'in-progress';
  if (state === 'delay') { delayed = true; state = 'in-progress'; }   // overdue → orange fill
  const notScope = (state === 'not-in-scope' || state === 'notInScope');

  let visualMesh = null;
  let edgeMat;
  if (notScope)                     {                                          edgeMat = NOTSCOPE_MAT; }
  else if (delayed)                 { if (state === 'done' || state === 'in-progress') visualMesh = filledMesh(geo, 'delay'); edgeMat = DELAYED_MAT; }
  else if (state === 'done')        { visualMesh = filledMesh(geo);            edgeMat = DONE_EDGE_MAT; }     // green
  else if (state === 'in-progress') { visualMesh = filledMesh(geo, 'planned'); edgeMat = ACTIVE_EDGE_MAT; }  // blue
  else                              {                                          edgeMat = PENDING_MAT; }       // grey

  if (visualMesh) {
    visualMesh.position.set(...position);
    visualMesh.userData = { ...userData, state, delayed };
    parent.add(visualMesh);
    interactive.push(visualMesh);
  }

  // Every element shows its outline — keeps parts visually distinct.
  const edge = makeEdge(geo, edgeMat);
  edge.position.set(...position);
  edge.userData = { element: userData.element };
  parent.add(edge);

  // Pending elements have no visible mesh — give them an invisible click target.
  if (!visualMesh) {
    const clickTarget = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
    clickTarget.position.set(...position);
    clickTarget.userData = { ...userData, state, delayed };
    parent.add(clickTarget);
    interactive.push(clickTarget);
  }
}
