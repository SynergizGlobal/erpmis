// bridge3d/adapter.js
// ════════════════════════════════════════════════════════════════
//  Bridges between the data-entry form and the assembler's config.
//  - SAMPLE_PSC_SLAB: a hand-written config (faithful re-shaping of the
//    PROJECT object in bridge-monitor-mockup.html) so the viewer is fully
//    testable BEFORE the form is wired. Used for the parity check.
//  - fromFormData: maps the form's collectCurrentBridgeData() output to a
//    config. The form supplies structure (types + counts), not per-activity
//    progress, so statuses default to 'pending' with an overrides hook.
//    (v1: PSC Slab path. Pier-based types extend the support loop later.)
// ════════════════════════════════════════════════════════════════

import { typeFor, memberSpec } from './types.js';

const ACT = (r, s, c) => ({ reinforcement: r, shuttering: s, concreting: c });

// ── The reference PSC Slab (RUB 70/2), 1:1 with the existing monitor ──
export const SAMPLE_PSC_SLAB = {
  meta: { type: 'PSC Slab', code: 'RUB 70/2', name: 'PSC Slab Bridge', startDate: '2025-01-01', endDate: '2026-05-31' },

  supports: [
    {
      id: 'A1', kind: 'abutment', delayed: false,
      foundation: {
        type: 'Pile Foundation',
        piles: Array.from({ length: 8 }, (_, i) => ({ id: `Pilling A1_${i + 1}`, status: 'done' })),
        excavation: 'done', pcc: 'done', pileCap: ACT('done', 'done', 'done'),
      },
      lifts: [1, 2, 3, 4, 5].map(n => ({ lift: n, ...ACT('done', 'done', 'done') })),
      cap: ACT('done', 'done', 'done'),
      dirtWall: ACT('done', 'done', 'done'),
    },
    {
      id: 'A2', kind: 'abutment', delayed: true,
      foundation: {
        type: 'Pile Foundation',
        piles: Array.from({ length: 8 }, (_, i) => ({ id: `Pilling A2_${i + 1}`, status: 'done' })),
        excavation: 'done', pcc: 'done', pileCap: ACT('done', 'done', 'done'),
      },
      lifts: [
        { lift: 1, ...ACT('done', 'done', 'done') },
        { lift: 2, ...ACT('done', 'done', 'done') },
        { lift: 3, ...ACT('done', 'done', 'done') },
        { lift: 4, ...ACT('done', 'in-progress', 'pending') },
        { lift: 5, ...ACT('pending', 'pending', 'pending') },
      ],
      cap: ACT('pending', 'pending', 'pending'),
      dirtWall: ACT('pending', 'pending', 'pending'),
    },
  ],

  spans: [
    {
      id: 'A1-A2', from: 'A1', to: 'A2', spanType: 'PSC Slab',
      members: [
        { id: 1, ...ACT('done', 'done', 'done'),        stressing: 'done',    launching: 'done' },
        { id: 2, ...ACT('done', 'done', 'done'),        stressing: 'done',    launching: 'done' },
        { id: 3, ...ACT('done', 'done', 'done'),        stressing: 'done',    launching: 'done' },
        { id: 4, ...ACT('done', 'done', 'in-progress'), stressing: 'pending', launching: 'pending' },
        { id: 5, ...ACT('in-progress', 'pending', 'pending'), stressing: 'pending', launching: 'pending' },
      ],
    },
  ],

  finishing: {
    returnWalls: { A1: ACT('pending', 'pending', 'pending'), A2: ACT('pending', 'pending', 'pending') },
    topCoat: { coalTar: 'pending', cecriPaint: 'pending' },
  },
};

// ── Form → config (v1: PSC Slab). Statuses default to pending. ──
export function fromFormData(form, opts = {}) {
  const normalizeType = t => ((t || '').toUpperCase().includes('PSC SLAB') ? 'PSC Slab' : t);
  const type = normalizeType(form.bridgeType);
  const pending = () => ACT('pending', 'pending', 'pending');

  const supportKeys = [['A1', 'abutment1'], ['A2', 'abutment2']];
  const noPiers = Number(form.noPiers) || 0;
  for (let p = 1; p <= noPiers; p++) supportKeys.push([`P${p}`, `pier${p}`]);

  const supports = supportKeys.map(([id, key]) => {
    const pileCount = Number(form.piles && form.piles[key]) || 0;
    const liftCount = Number(form.lifts && form.lifts[key]) || 0;
    return {
      id, kind: 'abutment', delayed: false,
      foundation: {
        type: (form.foundationTypes && form.foundationTypes[key]) || 'Pile Foundation',
        piles: Array.from({ length: pileCount }, (_, k) => ({ id: `Pilling ${id}_${k + 1}`, status: 'pending' })),
        excavation: 'pending', pcc: 'pending', pileCap: pending(),
      },
      lifts: Array.from({ length: liftCount }, (_, k) => ({ lift: k + 1, ...pending() })),
      cap: pending(), dirtWall: pending(),
    };
  });

  const first = supports[0], last = supports[supports.length - 1];
  const slabCount = Number(form.girders && form.girders.span1) || 0;
  const spans = [{
    id: `${first.id}-${last.id}`, from: first.id, to: last.id, spanType: type,
    members: Array.from({ length: slabCount }, (_, k) => ({
      id: k + 1, reinforcement: 'pending', shuttering: 'pending', concreting: 'pending', stressing: 'pending', launching: 'pending',
    })),
  }];

  const returnWalls = {};
  supports.forEach(s => { returnWalls[s.id] = pending(); });

  const config = {
    meta: { type, code: form.bridgeNumber || '', name: form.bridgeDetails || type, startDate: form.startDate, endDate: form.endDate },
    supports, spans,
    finishing: { returnWalls, topCoat: { coalTar: 'pending', cecriPaint: 'pending' } },
  };

  // Optional hook to layer in real progress: opts.applyStatus(config)
  if (typeof opts.applyStatus === 'function') opts.applyStatus(config);
  return config;
}

// ── Clean selection form → config (used by bridge-form.html) ──
// Turns simple fields (type, counts, status mode) into a full progress-aware
// config for ANY family. statusMode: 'completed' | 'in-progress' | 'not-started'.
const PEND = () => ACT('pending', 'pending', 'pending');
const DONE = () => ACT('done', 'done', 'done');

function normalizeType(t) {
  const s = (t || '').trim();
  const map = {
    'psc slab': 'PSC Slab', 'rcc box': 'RCC Box', 'rcc twin box': 'RCC Twin Box', 'rcc slab': 'RCC Slab',
    'composite girder': 'Composite Girder', 'psc girder': 'PSC Girder', 'owg': 'OWG', 'open web girder': 'OWG',
    'open web steel girder': 'OWG', 'bow string girder': 'OWG', 'plate girder': 'OWG',   // steel through-spans
    'steel girder': 'Steel Girder', 'i girder': 'I Girder', 'box girder': 'Box Girder', 'viaduct': 'Viaduct',
    'rcc box + slab': 'RCC Box + Slab', 'psc slab + steel girder': 'PSC Slab + Steel Girder',
  };
  return map[s.toLowerCase()] || s || 'PSC Slab';
}

// Status pattern across n items at completion fraction f: first floor(f*n) done,
// next one in-progress, rest pending.
function states(n, f) {
  if (f >= 1) return Array(n).fill('done');
  if (f <= 0) return Array(n).fill('pending');
  const d = Math.floor(f * n);
  return Array.from({ length: n }, (_, i) => (i < d ? 'done' : i === d ? 'in-progress' : 'pending'));
}
// Fill an activity order to represent a single element's state.
function fillOrder(order, st) {
  if (st === 'pending') return Object.fromEntries(order.map(k => [k, 'pending']));
  if (st === 'done') return Object.fromEntries(order.map(k => [k, 'done']));
  const d = Math.max(1, Math.floor(order.length * 0.5));
  const o = {}; order.forEach((k, i) => { o[k] = i < d ? 'done' : i === d ? 'in-progress' : 'pending'; });
  return o;
}

export function buildConfig(opts = {}) {
  const type = normalizeType(opts.type || 'PSC Slab');
  const t = typeFor(type);
  const meta = {
    type, family: t.family, code: opts.code || '', name: opts.name || type,
    startDate: opts.startDate || '', endDate: opts.endDate || '', lines: Math.max(1, Number(opts.lines) || 1),
  };
  return t.family === 'box' ? buildBoxConfig(type, t, meta, opts) : buildLinearConfig(type, t, meta, opts);
}

function buildLinearConfig(type, t, meta, opts) {
  const mode = opts.statusMode || 'in-progress';
  const spansN = Math.max(1, Number(opts.spans) || 1);
  const supportsN = spansN + 1;
  const foundation = opts.foundation || 'Pile Foundation';
  const piles = Math.max(0, Number(opts.pilesPerAbutment) || 8);
  const liftsN = Math.max(1, Number(opts.lifts) || 5);
  // A box girder / through-truss is a single full-width unit per span; other
  // members (slabs, I-girders) repeat across the deck.
  const singleUnit = t.defaultMember === 'rccBoxGirder' || t.defaultMember === 'boxGirder' || t.defaultMember === 'owg';
  const membersN = singleUnit ? 1 : Math.max(1, Number(opts.girders || opts.slabs) || 5);
  const delayedLast = !!opts.delayedLast;

  // Completion fraction along the bridge (construction starts at the A1 end).
  const frac = (i, n) => mode === 'completed' ? 1 : mode === 'not-started' ? 0
    : Math.max(0, 1 - (i / Math.max(1, n - 1)) * 0.9);
  const sid = i => (i === 0 ? 'A1' : i === supportsN - 1 ? 'A2' : `P${i}`);

  const makeSupport = (i) => {
    const id = sid(i);
    const isAbut = i === 0 || i === supportsN - 1;
    const f = frac(i, supportsN);
    const started = f > 0, full = f >= 1;
    const sub = started ? 'done' : 'pending';
    const base = { excavation: sub, pcc: sub, pileCap: started ? DONE() : PEND() };
    const fnd = (foundation === 'Open Foundation') ? { type: 'Open Foundation', piles: [], ...base }
      : (foundation === 'Well Foundation') ? { type: 'Well Foundation', piles: [], ...base }
      : { type: 'Pile Foundation', piles: Array.from({ length: piles }, (_, k) => ({ id: `Pilling ${id}_${k + 1}`, status: sub })), ...base };
    return {
      id, kind: isAbut ? 'abutment' : 'pier', delayed: delayedLast && i === supportsN - 1,
      foundation: fnd,
      lifts: states(liftsN, f).map((st, k) => ({ lift: k + 1, ...fillOrder(['reinforcement', 'shuttering', 'concreting'], st) })),
      cap: full ? DONE() : (f > 0.6 ? ACT('done', 'in-progress', 'pending') : PEND()),
      dirtWall: isAbut ? (full ? DONE() : PEND()) : PEND(),
    };
  };

  const supports = Array.from({ length: supportsN }, (_, i) => makeSupport(i));

  // REAL span length from structure_details ('N x L'): opts.spanLength = L (per span),
  // or opts.length = total (split evenly). 0/absent -> builder falls back to its default (24 m).
  const spanLen = Number(opts.spanLength) || (Number(opts.length) ? Number(opts.length) / spansN : 0);
  const spans = Array.from({ length: spansN }, (_, i) => {
    const from = supports[i].id, to = supports[i + 1].id;
    const memberKind = type === 'PSC Slab + Steel Girder' ? (i % 2 ? 'steelGirder' : 'pscSlab') : t.defaultMember;
    const spec = memberSpec(memberKind);
    const sf = frac(i, spansN);
    const members = states(membersN, sf).map((st, k) => ({ id: k + 1, ...fillOrder(spec.order, st) }));
    const spanState = sf >= 1 ? 'done' : sf > 0 ? 'in-progress' : 'pending';
    const span = { id: `${from}-${to}`, from, to, spanType: type, memberKind, members };
    if (spanLen > 0) span.length = spanLen;                 // drives real x-spacing in buildBridge
    if (spec.hasDeck) span.deck = fillOrder(['reinforcement', 'shuttering', 'concreting'], spanState);
    return span;
  });

  const rw = mode === 'completed' ? DONE() : PEND();
  const returnWalls = {};
  returnWalls[supports[0].id] = rw;
  returnWalls[supports[supportsN - 1].id] = rw;
  const topCoat = mode === 'completed' ? { coalTar: 'done', cecriPaint: 'done' } : { coalTar: 'pending', cecriPaint: 'pending' };

  return { meta, supports, spans, finishing: { returnWalls, topCoat } };
}

function buildBoxConfig(type, t, meta, opts) {
  const mode = opts.statusMode || 'in-progress';
  const cells = Math.max(1, Number(opts.cells) || t.cells || 1);   // REAL cell count from structure_details
  const order = ['raft', 'bottomHaunch', 'wall1', 'wall2', ...(cells >= 2 ? ['middleWall'] : []), 'topHaunch', 'topSlab', 'deck'];
  const sts = states(order.length, mode === 'completed' ? 1 : mode === 'not-started' ? 0 : 0.55);
  const parts = {};
  order.forEach((name, i) => { parts[name] = fillOrder(['reinforcement', 'shuttering', 'concreting'], sts[i]); });
  const box = { cells, parts };
  if (opts.length) box.length = Number(opts.length);
  if (Number(opts.boxW) > 0) box.cellW = Number(opts.boxW);        // REAL clear width per cell (m)
  if (Number(opts.boxH) > 0) box.cellH = Number(opts.boxH);        // REAL clear height (m)
  return { meta, box, finishing: { approach: mode === 'completed' ? DONE() : PEND() } };
}

// ── Detailed config: each pier and each span individually specified ──
// opts.supports[] = [{ foundation, piles, lifts }]  (length = spansN + 1)
// opts.spans[]    = [{ spanType, girders, length }] (length = spansN)
// Lets the form make a multi-type bridge with a unique foundation/pile/lift
// count per pier and a different span type / girder count per span.
export function buildConfigDetailed(opts = {}) {
  const type = normalizeType(opts.type || 'PSC Slab');
  const t = typeFor(type);
  const meta = {
    type, family: t.family, code: opts.code || '', name: opts.name || type,
    startDate: opts.startDate || '', endDate: opts.endDate || '', lines: Math.max(1, Number(opts.lines) || 1),
  };
  if (t.family === 'box') return buildBoxConfig(type, t, meta, opts);  // culverts have no piers/spans

  const mode = opts.statusMode || 'in-progress';
  const spansIn = opts.spans || [];
  const supportsIn = opts.supports || [];
  const supportsN = supportsIn.length || (spansIn.length + 1);
  const spansN = spansIn.length || Math.max(1, supportsN - 1);
  const frac = (i, n) => mode === 'completed' ? 1 : mode === 'not-started' ? 0 : Math.max(0, 1 - (i / Math.max(1, n - 1)) * 0.9);
  const sid = i => (i === 0 ? 'A1' : i === supportsN - 1 ? 'A2' : `P${i}`);

  const supports = [];
  for (let i = 0; i < supportsN; i++) {
    const c = supportsIn[i] || {};
    const id = sid(i), isAbut = (i === 0 || i === supportsN - 1);
    const f = frac(i, supportsN), started = f > 0, full = f >= 1, sub = started ? 'done' : 'pending';
    const foundation = c.foundation || 'Pile Foundation';
    const nPiles = Math.max(0, Number(c.piles) || 0);
    const liftsN = Math.max(1, Number(c.lifts) || 1);
    const base = { excavation: sub, pcc: sub, pileCap: started ? DONE() : PEND() };
    const fnd = (foundation === 'Open Foundation') ? { type: 'Open Foundation', piles: [], ...base }
      : (foundation === 'Well Foundation') ? { type: 'Well Foundation', piles: [], ...base }
      : { type: 'Pile Foundation', piles: Array.from({ length: nPiles }, (_, k) => ({ id: `Pilling ${id}_${k + 1}`, status: sub })), ...base };
    supports.push({
      id, kind: isAbut ? 'abutment' : 'pier', delayed: !!opts.delayedLast && i === supportsN - 1,
      foundation: fnd,
      lifts: states(liftsN, f).map((st, k) => ({ lift: k + 1, ...fillOrder(['reinforcement', 'shuttering', 'concreting'], st) })),
      cap: full ? DONE() : (f > 0.6 ? ACT('done', 'in-progress', 'pending') : PEND()),
      dirtWall: isAbut ? (full ? DONE() : PEND()) : PEND(),
    });
  }

  const spans = [];
  for (let i = 0; i < spansN; i++) {
    const c = spansIn[i] || {};
    const from = supports[i].id, to = supports[i + 1].id;
    const spanType = normalizeType(c.spanType || type);
    const memberKind = typeFor(spanType).defaultMember;
    const spec = memberSpec(memberKind);
    const sf = frac(i, spansN);
    const single = (memberKind === 'boxGirder' || memberKind === 'rccBoxGirder' || memberKind === 'owg');
    const membersN = single ? 1 : Math.max(1, Number(c.girders) || 5);
    const members = states(membersN, sf).map((st, k) => ({ id: k + 1, ...fillOrder(spec.order, st) }));
    const span = { id: `${from}-${to}`, from, to, spanType, memberKind, members };
    if (c.length) span.length = Number(c.length);
    if (spec.hasDeck) { const v = sf >= 1 ? 'done' : sf > 0 ? 'in-progress' : 'pending'; span.deck = fillOrder(['reinforcement', 'shuttering', 'concreting'], v); }
    spans.push(span);
  }

  const rw = mode === 'completed' ? DONE() : PEND();
  const returnWalls = {}; returnWalls[supports[0].id] = rw; returnWalls[supports[supportsN - 1].id] = rw;
  const topCoat = mode === 'completed' ? { coalTar: 'done', cecriPaint: 'done' } : { coalTar: 'pending', cecriPaint: 'pending' };
  return { meta, supports, spans, finishing: { returnWalls, topCoat } };
}
