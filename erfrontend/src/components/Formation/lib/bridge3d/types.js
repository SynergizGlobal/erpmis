// bridge3d/types.js
// ════════════════════════════════════════════════════════════════
//  THE TYPE REGISTRY (derived from the MRVC PMIS vocabulary).
//  - TYPES: every bridge type → its family ('linear' | 'box'), default
//    span member, support kinds, finishing.
//  - MEMBER_SPECS: every deck member kind → how it renders + its activity
//    sequence. Spans may override the member kind per span (so mixed
//    bridges like "PSC Slab + Steel Girder" work).
//  - typeFor(): returns a generic linear fallback for ANY unknown type,
//    so the library never fails to render — the "full proof" guarantee.
// ════════════════════════════════════════════════════════════════
import { ORDERS } from './status.js';

// Deck member kinds. `part` = shape builder, `dim` = key in dimensions.linear,
// `order` = activity sequence (drives state), hasDeck = needs a deck slab on top.
export const MEMBER_SPECS = {
  pscSlab:         { element: 'PSC Slab',        part: 'pscSlab', dim: 'pscSlab', order: ORDERS.pscSlab,        activitiesKeys: ORDERS.rsc, extrasKeys: ['stressing', 'launching'], hasDeck: false },
  rccSlab:         { element: 'RCC Slab',        part: 'pscSlab', dim: 'pscSlab', order: ORDERS.rccSlab,        activitiesKeys: ORDERS.rsc, extrasKeys: [],                       hasDeck: false },
  pscGirder:       { element: 'PSC Girder',      part: 'pscGirder',    dim: 'girder',  order: ORDERS.pscGirder,       activitiesKeys: ORDERS.pscGirder,       extrasKeys: [], hasDeck: true },
  compositeGirder: { element: 'Composite Girder',part: 'iGirder',      dim: 'girder',  order: ORDERS.compositeGirder, activitiesKeys: ORDERS.compositeGirder, extrasKeys: [], hasDeck: true },
  steelGirder:     { element: 'Steel Girder',    part: 'steelGirder',  dim: 'girder',  order: ORDERS.steelGirder,     activitiesKeys: ORDERS.steelGirder,     extrasKeys: [], hasDeck: true },
  iGirder:         { element: 'I Girder',        part: 'iGirder',      dim: 'girder',  order: ORDERS.iGirder,         activitiesKeys: ORDERS.iGirder,         extrasKeys: [], hasDeck: true },
  boxGirder:       { element: 'Box Girder',      part: 'boxGirder',    dim: 'boxGirder', order: ORDERS.boxGirder,     activitiesKeys: ORDERS.boxGirder,       extrasKeys: [], hasDeck: false },
  rccBoxGirder:    { element: 'RCC Box Girder',  part: 'rccBoxGirder', dim: 'boxGirder', order: ORDERS.rsc,           activitiesKeys: ORDERS.rsc,             extrasKeys: [], hasDeck: false },
  owg:             { element: 'OWG',             part: 'owg',          dim: 'owg',     order: ORDERS.owg,             activitiesKeys: ORDERS.owg,             extrasKeys: [], hasDeck: false },
};

export function memberSpec(kind) { return MEMBER_SPECS[kind] || MEMBER_SPECS.pscSlab; }

function linearType(id, label, member) {
  return { id, label, family: 'linear', dimsKey: 'linear', supportKinds: ['abutment', 'pier'], defaultMember: member, finishing: ['returnWall', 'topCoat'] };
}

export const TYPES = {
  // ── Linear family: abutments + piers + spans ──
  'PSC Slab':                linearType('PSC Slab', 'PSC Slab', 'pscSlab'),
  'RCC Slab':                linearType('RCC Slab', 'RCC Slab', 'rccSlab'),
  'PSC Girder':              linearType('PSC Girder', 'PSC Girder', 'pscGirder'),
  'Composite Girder':        linearType('Composite Girder', 'Composite Girder', 'compositeGirder'),
  'Steel Girder':            linearType('Steel Girder', 'Steel Girder', 'steelGirder'),
  'I Girder':                linearType('I Girder', 'I Girder', 'iGirder'),
  'Box Girder':              linearType('Box Girder', 'Box Girder', 'boxGirder'),
  'RCC Box Girder':          linearType('RCC Box Girder', 'RCC Box Girder', 'rccBoxGirder'),
  'OWG':                     linearType('OWG', 'Open Web Girder', 'owg'),
  'Viaduct':                 linearType('Viaduct', 'Viaduct', 'boxGirder'),
  // Mixed-span bridge: spans carry their own memberKind; default shown is slab.
  'PSC Slab + Steel Girder': linearType('PSC Slab + Steel Girder', 'PSC Slab + Steel Girder', 'pscSlab'),

  // ── Box-culvert family ──
  'RCC Box':       { id: 'RCC Box',       label: 'RCC Box',       family: 'box', dimsKey: 'box', cells: 1, finishing: ['approach'] },
  'RCC Twin Box':  { id: 'RCC Twin Box',  label: 'RCC Twin Box',  family: 'box', dimsKey: 'box', cells: 2, finishing: ['approach'] },
  'RCC Box + Slab':{ id: 'RCC Box + Slab',label: 'RCC Box + Slab',family: 'box', dimsKey: 'box', cells: 1, finishing: ['approach'] },
};

// Returns the recipe for a type, or a generic linear fallback for anything
// not explicitly modelled (so any bridge in the dataset still renders).
export function typeFor(typeId) {
  if (TYPES[typeId]) return TYPES[typeId];
  return {
    id: typeId || 'Generic', label: typeId || 'Generic',
    family: 'linear', dimsKey: 'linear', supportKinds: ['abutment', 'pier'],
    defaultMember: 'pscSlab', finishing: ['returnWall', 'topCoat'], generic: true,
  };
}

// Canonical ordering for the stage-track / filter chips (any categories the
// model actually contains are shown in this order; unknowns are appended).
export const CATEGORY_ORDER = [
  'Pile', 'Open foundation', 'Well', 'Pile cap', 'Footing',
  'Abutment wall', 'Pier column', 'Abutment cap', 'Pier cap', 'Bearing/Pedestal', 'Dirt wall',
  'PSC Slab', 'RCC Slab', 'PSC Girder', 'Composite Girder', 'Steel Girder', 'I Girder', 'Box Girder', 'RCC Box Girder', 'OWG', 'Deck slab',
  'Raft', 'Bottom haunch', 'Wall', 'Middle wall', 'Top haunch', 'Top slab', 'Box deck',
  'Return wall', 'Retaining wall', 'Toe wall', 'Approach wall', 'Top coat',
];
