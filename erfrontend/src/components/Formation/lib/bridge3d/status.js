// bridge3d/status.js
// ════════════════════════════════════════════════════════════════
//  Status math + the SCRUB timeline + the activity vocabulary for
//  every bridge family. scaleSeqState(activities, order) generalizes
//  the per-element done/in-progress/pending logic for ANY ordered list
//  of sub-activities — so a new element kind just declares its `order`.
// ════════════════════════════════════════════════════════════════

let SCRUB = 1.0;
export function setScrub(v) { SCRUB = v; }
export function getScrub() { return SCRUB; }

export function activityScore(s) {
  if (s === 'done') return 1.0;
  if (s === 'in-progress') return 0.5;
  return 0;
}

// Walk `order`, summing scores; stop at the first incomplete step. Scale by
// SCRUB, then bucket. order=['status'] → single-status (pile/pcc).
export function scaleSeqState(activities, order) {
  let total = 0;
  for (const k of order) {
    const v = activityScore(activities ? activities[k] : undefined);
    total += v;
    if (v < 1) break;
  }
  total *= SCRUB;
  if (total >= order.length) return 'done';
  if (total > 0) return 'in-progress';
  return 'pending';
}

export function seqProgressPct(activities, order) {
  let total = 0;
  for (const k of order) total += activityScore(activities ? activities[k] : undefined);
  return Math.round((total / order.length) * 100 * SCRUB);
}

export function scaleSimpleState(statusStr) {
  return scaleSeqState({ status: statusStr }, ['status']);
}

// ════════════════════════════════════════════════════════════════
//  ACTIVITY ORDERS — the construction sequence per element kind.
//  Sourced from the PMIS form's activityMappings (the authoritative
//  schema for this dataset) + the construction reality of each member.
// ════════════════════════════════════════════════════════════════
export const ORDERS = {
  status:           ['status'],                                                  // pile, pcc, simple flags
  rsc:              ['reinforcement', 'shuttering', 'concreting'],               // RCC elements / caps / walls
  pscSlab:          ['reinforcement', 'shuttering', 'concreting', 'stressing', 'launching'],
  rccSlab:          ['reinforcement', 'shuttering', 'concreting'],
  pscGirder:        ['casting', 'stressing', 'launching'],
  iGirder:          ['casting', 'stressing', 'launching'],
  boxGirder:        ['reinforcement', 'shuttering', 'concreting', 'stressing', 'launching'],
  compositeGirder:  ['girderFabrication', 'reinforcement', 'concreting', 'transportation', 'launching'],
  owg:              ['fabrication', 'transportation', 'assembly', 'launching'],
  steelGirder:      ['fabrication', 'transportation', 'launching'],
  deck:             ['reinforcement', 'shuttering', 'concreting'],
  topCoat:          ['coalTar', 'cecriPaint'],
};

// Pretty labels for the info panel.
export const PRETTY = {
  status: 'Status', reinforcement: 'Reinforcement', shuttering: 'Shuttering',
  concreting: 'Concreting', concrete: 'Concrete', stressing: 'Stressing',
  launching: 'Launching', casting: 'Casting', transportation: 'Transportation',
  fabrication: 'Fabrication', assembly: 'Assembly', girderFabrication: 'Girder Fabrication',
  erection: 'Erection', boring: 'Boring', piling: 'Piling',
  coalTar: 'Coal tar', cecriPaint: 'Cecri paint',
};
export function prettyKey(k) { return PRETTY[k] || k; }

// Back-compat aliases used across modules.
export const RSC = ORDERS.rsc;
export const SLAB_ORDER = ORDERS.pscSlab;

// ════════════════════════════════════════════════════════════════
//  REAL DB PROGRESS (component_scurve) — drives the month bar.
//  Monthly increments are cumulatively summed (per component, per
//  category) and normalized to the planned total, so the value at a
//  date = % complete. The month bar selects a date; each 3D part takes
//  its status from its component's cumulative Planned/Actual at that
//  date, mapped to the colour code.
//
//  DB = { months:[date,...], idx, byComp: Map<component, [{date,p,a}]> }
// ════════════════════════════════════════════════════════════════
let DB = null;
export function setDbProgress(db) { DB = db; }
export function clearDbProgress() { DB = null; }
export function dbActive() { return !!DB; }
export function dbMonths() { return DB ? DB.months : []; }
export function setDbMonth(i) { if (DB) DB.idx = Math.max(0, Math.min(i, DB.months.length - 1)); }
export function dbCurrentDate() { return DB ? DB.months[DB.idx] : null; }

// 3D part element name → DB component name (RCC Box family).
const ELEM2COMP = {
  'Raft': 'Bottom Slab', 'Bottom haunch': 'Bottom Slab',
  'Wall': 'Side Walls', 'Middle wall': 'Side Walls',
  'Top slab': 'Top Slab', 'Top haunch': 'Top Slab', 'Box deck': 'Top Slab',
  'Approach wall': 'Approach Wall',
};

// Status of a part's component at the selected month, per the colour code:
//   actual (green)  = any actual progress recorded
//   delay  (orange) = planned to be complete by now, but no actual
//   planned (blue)  = planned underway, no actual yet
//   pending (grey)  = before its planned start
//   not-in-scope (white) = bridge has no such component
export function dbStateFor(element) {
  if (!DB) return null;
  const comp = ELEM2COMP[element];
  if (!comp) return null;                 // unmapped → caller uses synthetic
  const rec = DB.byComp.get(comp);
  if (!rec || !rec.length) return 'not-in-scope';
  const date = DB.months[DB.idx];
  let p = 0, a = 0;
  for (let k = 0; k < rec.length; k++) {
    if (rec[k].date <= date) { p = rec[k].p; a = rec[k].a; } else break;
  }
  if (a > 0.001) return 'actual';
  if (p >= 0.999) return 'delay';
  if (p > 0.001) return 'planned';
  return 'pending';
}

// Build the DB context from the API's component series (raw monthly
// increments with category). Cumulatively sums + normalizes to the
// planned total per component.
export function buildDbContext(components) {
  const byComp = new Map();
  const allDates = new Set();
  const asArr = x => Array.isArray(x) ? x : (x == null ? [] : [x]);
  asArr(components).forEach(c => {
    const planned = {}, actual = {};
    asArr(c.series).forEach(s => {
      const d = s.date; allDates.add(d);
      const v = Number(s.pct) || 0;
      if (s.cat === 'Actual') actual[d] = (actual[d] || 0) + v;
      else if (s.cat === 'Planned') planned[d] = (planned[d] || 0) + v;   // ignore 'Expected'
    });
    const dates = [...new Set([...Object.keys(planned), ...Object.keys(actual)])].sort();
    const totalP = Object.values(planned).reduce((x, y) => x + y, 0) || 1;
    let cp = 0, ca = 0;
    const pts = dates.map(d => { cp += (planned[d] || 0); ca += (actual[d] || 0); return { date: d, p: cp / totalP, a: ca / totalP }; });
    byComp.set(c.component, pts);
  });
  const months = [...allDates].sort();
  return { months, idx: months.length - 1, byComp };
}

// ── MONTHS ──
export const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const START = { y: 2025, m: 1 };
export const TODAY = { y: 2026, m: 5 };
export const MONTH_COUNT = (TODAY.y - START.y) * 12 + (TODAY.m - START.m);
export function monthLabel(idx) {
  const startIdx = START.y * 12 + (START.m - 1);
  const abs = startIdx + idx;
  return `${MONTHS[abs % 12]} ${Math.floor(abs / 12)}`;
}
