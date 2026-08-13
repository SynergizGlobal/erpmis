// bridge3d/dimensions.js
// ════════════════════════════════════════════════════════════════
//  Type-based DEFAULT dimensions. The dataset supplies counts + types,
//  not physical sizes — so sizes come from here. Two dimension sets:
//    'linear' — abutments/piers + spans (PSC/RCC slab, girders, OWG, …)
//    'box'    — RCC Box / Twin Box culverts
//  The 'linear' values reproduce the original PSC Slab monitor exactly,
//  so PSC Slab stays pixel-faithful while every other linear type reuses
//  the same substructure dimensions. All units ≈ metres.
// ════════════════════════════════════════════════════════════════

const LINEAR = {
  axis:        { startX: -2, spanLength: 20 },   // first support X + default span length
  deck:        { slabGap: 0.55, stripGap: 8, edgeInset: 0.2 }, // slab spacing / twin-track gap
  // foundations
  pile:        { r: 0.32, h: 3.2, segs: 14, cols: 2, dx: 1, dz: 2 },
  pcc:         { padXZ: 0.4, h: 0.1, y: 0.05 },
  pileCap:     { w: 4, h: 1, d: 10, baseGap: 0.1 },
  openFooting: { w: 5, h: 1.2, d: 11, baseGap: 0.1 },
  well:        { r: 2.2, h: 3.2, segs: 24 },
  // substructure body
  wall:        { w: 1.5, h: 5, d: 10, liftCount: 5 },  // abutment body (lifts)
  abutmentCap: { w: 1.5, h: 0.7, d: 10 },
  dirtWall:    { w: 0.4, h: 1.2, d: 10 },
  pierCol:     { r: 0.55, h: 5, segs: 18 },            // pier column
  pierCap:     { w: 1.7, h: 0.9, d: 10 },
  bearing:     { w: 0.5, h: 0.15, d: 0.6 },
  // superstructure members
  pscSlab:     { len: 18, h: 0.7, w: 1.5 },            // slab member (len = along span x, w = across z)
  girder:      { len: 18, h: 1.3, w: 0.55, pitch: 1.7 }, // beam member
  owg:         { len: 18, h: 3.4, w: 9.0, pitch: 3.2 },  // through-truss unit: 2 Warren trusses + bottom deck, full width
  boxGirder:   { len: 18, h: 1.6, w: 5.0 },              // wide hollow box girder (one per span)
  deckSlab:    { h: 0.25, inset: 0.3 },               // deck slab over a girder strip
  // finishing
  returnWall:    { w: 1.5, h: 5, d: 0.3 },
  retainingWall: { w: 0.6, h: 3, d: 6 },
  toeWall:       { w: 0.5, h: 1, d: 6 },
  topCoat:       { h: 0.06, inset: 0.2, y: 0.03 },
};

// RCC Box / Twin Box culvert (a portal cross-section extruded along the crossing).
const BOX = {
  axis:    { startX: 0 },
  length:  16,            // crossing length along the bridge axis (x)
  cellW:   6,             // clear width of one cell (z)
  clearH:  5,             // clear height (y)
  wall:    { th: 0.6 },   // side/middle wall thickness
  raft:    { th: 0.8, overhang: 0.4 },
  topSlab: { th: 0.7 },
  haunch:  { size: 0.6 }, // fillet at inner corners (approx as small box)
  deck:    { th: 0.1, y: 0.02 }, // wearing coat on top
  approach:{ w: 0.5, h: 3, d: 6 }, // approach/wing wall
};

export const DIMENSIONS = { linear: LINEAR, box: BOX };

export function dimsFor(key) {
  const d = DIMENSIONS[key];
  if (!d) throw new Error(`No default dimensions for "${key}"`);
  return d;
}
