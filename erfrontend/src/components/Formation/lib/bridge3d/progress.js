// bridge3d/progress.js
// ════════════════════════════════════════════════════════════════
//  CONSTRUCTION-SEQUENCE CORRECTION.
//  PMIS element_progress rows are updated independently, so they can be
//  physically impossible — e.g. a Top Haunch at 100% while the Bottom
//  Haunch is 0%, or an Abutment Cap "done" while its foundation isn't.
//  A structure is built bottom-up: nothing can be more complete than the
//  least-complete element built before it. enforceSequence() caps each
//  element's % by the minimum of everything earlier in the build order.
// ════════════════════════════════════════════════════════════════

// build order (small number = built first / lower down)
const ELEMENT_RANK = {
  'Pile': 10, 'Well': 10, 'Open Foundation': 10, 'Open foundation': 10, 'Raft': 10, 'PCC': 12,
  'Pile Cap': 15, 'Pile cap': 15,
  'Abutment': 20, 'Abutment wall': 20, 'Wall 1': 20, 'Wall 2': 20, 'Middle wall': 20, 'Pier': 20, 'Pier column': 20, 'Dirt wall': 22,
  'Bottom Haunch': 25, 'Bottom haunch': 25,
  'Abutment Cap': 30, 'Abutment cap': 30, 'Pier Cap': 30, 'Pier cap': 30,
  'Bearing/Pedestal': 35,
  'Top Haunch': 38, 'Top haunch': 38,
  'Composite Girder': 40, 'PSC Girder': 40, 'Steel Girder': 40, 'Box Girder': 40, 'PSC Slab': 40, 'RCC Slab': 40, 'OWG': 40,
  'Top Slab': 42, 'Top slab': 42, 'Deck Slab': 42, 'Deck slab': 42,
  'Deck': 45, 'Box deck': 45,
  'Retaining Wall-1': 50, 'Retaining Wall-2': 50, 'Return wall': 50, 'Approach wall': 50,
  'Painting': 60, 'Top coat': 60,
};
function rankOf(name) {
  if (name in ELEMENT_RANK) return ELEMENT_RANK[name];
  const low = String(name).toLowerCase();
  for (const k in ELEMENT_RANK) if (k.toLowerCase() === low) return ELEMENT_RANK[k];
  return 55;                                          // unknown → treat as a late finishing item
}

// library (bridge3d) part-element name  →  candidate PMIS names (WCR + SWR spellings)
const ELEM_ALIAS = {
  'open foundation': ['Open Foundation', 'Foundation'], 'foundation': ['Foundation', 'Open Foundation'],
  'abutment wall': ['Abutment'], 'abutment cap': ['Abutment Cap'],
  'pier column': ['Pier'], 'pier cap': ['Pier Cap'], 'pile cap': ['Pile Cap'],
  'deck slab': ['Deck Slab', 'Deck'], 'composite girder': ['Composite Girder'],
  'psc girder': ['PSC Girder'], 'steel girder': ['Steel Girder'], 'psc slab': ['PSC Slab'], 'rcc slab': ['RCC Slab'],
  'owg': ['OWG', 'Open Web Girder'],
  'return wall': ['Retaining Wall-1', 'Retaining Wall-2', 'Return/Wing Wall', 'Return wall'],
  'dirt wall': ['Dirt wall', 'Abutment Dirt wall'], 'top coat': ['Painting'],
  'box deck': ['Deck'], 'top slab': ['Top Slab', 'Deck'], 'bottom haunch': ['Bottom Haunch'], 'top haunch': ['Top Haunch'],
};
// look up a part's % in an element map, tolerating case + library/PMIS (WCR/SWR) name differences
export function elementPct(elements, name) {
  if (!elements || name == null) return null;
  if (name in elements) return elements[name];
  const low = String(name).toLowerCase();
  for (const k in elements) if (k.toLowerCase() === low) return elements[k];
  const alias = ELEM_ALIAS[low];
  if (alias) {
    for (const cand of alias) {
      if (cand in elements) return elements[cand];
      const cl = cand.toLowerCase();
      for (const k in elements) if (k.toLowerCase() === cl) return elements[k];
    }
  }
  return null;
}

// Return a NEW element→pct map where each element is capped by the least-complete
// element built before it. Same-rank siblings (e.g. Wall 1 / Wall 2) do NOT cap
// each other, but their minimum caps everything above them.
export function enforceSequence(elements) {
  if (!elements) return {};
  const entries = Object.keys(elements)
    .map(k => ({ k, v: Math.max(0, Math.min(1, +elements[k] || 0)), r: rankOf(k) }))
    .sort((a, b) => a.r - b.r);
  const out = {};
  let cap = Infinity;                                 // min raw % of all earlier ranks
  let i = 0;
  while (i < entries.length) {
    const r = entries[i].r; let groupMin = Infinity;
    while (i < entries.length && entries[i].r === r) {
      out[entries[i].k] = Math.min(entries[i].v, cap);
      groupMin = Math.min(groupMin, entries[i].v);
      i++;
    }
    cap = Math.min(cap, groupMin);
  }
  return out;
}
