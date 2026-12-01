// bridge-catalog.js — the SINGLE canonical list of structures the parts library supports.
// Both the form (UI dropdowns) and the combiner read from this, so they never drift apart.
// `kind` values match ROLE_BY_KIND in bridge-parts.js.

// Span (superstructure) types for a linear bridge. girders:true = multi-girder span (ask girder count).
export const SPAN_TYPES = [
  { kind: 'pscSlab',         label: 'PSC Slab',             girders: true  },
  { kind: 'rccSlab',         label: 'RCC Slab',             girders: true  },
  { kind: 'pscGirder',       label: 'PSC Girder (bulb-tee)',girders: true  },
  { kind: 'steelGirder',     label: 'Steel Girder',         girders: true  },
  { kind: 'compositeGirder', label: 'Composite Girder',     girders: true  },
  { kind: 'boxGirder',       label: 'Box Girder',           girders: false },
  { kind: 'twinBoxGirder',   label: 'Twin Box Girder',      girders: false },
  { kind: 'owg',             label: 'OWG (through truss)',   girders: false },
  { kind: 'cableStayed',     label: 'Cable-stayed',         girders: false },
];

// Box / culvert family (single unit, no spans/piers).
export const BOX_TYPES = [
  { type: 'RCC Box (single)', cells: 1 },
  { type: 'RCC Box Double',   cells: 2 },
  { type: 'Hume Pipe',        pipe: true },
];

export const FOUNDATIONS = ['Pile Foundation', 'Open Foundation', 'Well Foundation'];

export const labelForKind = k => (SPAN_TYPES.find(s => s.kind === k) || {}).label || k;
export const spanTypeOf = k => SPAN_TYPES.find(s => s.kind === k) || SPAN_TYPES[0];
