// bridge3d/assembler.js
// ════════════════════════════════════════════════════════════════
//  THE GENERIC LAYOUT ENGINE.
//  Dispatches by family:
//    'linear' → abutments + piers + spans (PSC/RCC slab, girders, OWG,
//               multi-span, twin-track). Foundations: pile / open / well.
//    'box'    → RCC Box / Twin Box culvert.
//  Everything is count- and dimension-driven (nothing hardcodes "8 piles"
//  or "5 slabs"). A single span of PSC slabs on two abutments reproduces
//  the original monitor exactly.
// ════════════════════════════════════════════════════════════════
import { THREE } from './infra.js';
import { PARTS } from './parts.js';
import { DIMENSIONS } from './dimensions.js';
import { scaleSeqState, RSC, dbActive, dbStateFor } from './status.js';
import { memberSpec } from './types.js';

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const pending = () => ({ reinforcement: 'pending', shuttering: 'pending', concreting: 'pending' });

// ── Scene framing — derived from the model ──
export function bounds(config, typeEntry) {
  if (typeEntry.family === 'box') {
    const D = DIMENSIONS.box;
    const len = (config.box && config.box.length) || D.length;
    return { SCENE_LEN: len + 12, SCENE_MID: 0, PILE_H: D.raft.th + 0.2 };
  }
  const D = DIMENSIONS.linear;
  const xs = supportXMap(config, D);
  const v = Object.values(xs);
  return { SCENE_LEN: (Math.max(...v) - Math.min(...v)) + D.pileCap.w, SCENE_MID: (Math.min(...v) + Math.max(...v)) / 2, PILE_H: D.pile.h };
}

function supportXMap(config, D) {
  const xs = {};
  const spans = config.spans || [];
  let x = D.axis.startX;
  config.supports.forEach((s, i) => {
    if (i > 0) x += (spans[i - 1] && spans[i - 1].length) || D.axis.spanLength;
    xs[s.id] = x;
  });
  return xs;
}

export function assemble(config, typeEntry, ctx) {
  ctx.interactive = [];
  const group = (typeEntry.family === 'box')
    ? buildBox(config, typeEntry, ctx)
    : buildLinear(config, typeEntry, ctx);
  return { group, interactive: ctx.interactive };
}

// ════════════════════════════════════════════════════════════════
//  LINEAR FAMILY
// ════════════════════════════════════════════════════════════════
function buildLinear(config, typeEntry, ctx) {
  const D = DIMENSIONS.linear;
  const group = new THREE.Group();
  const supports = config.supports || [];
  const spans = config.spans || [];
  const lines = Math.max(1, (config.meta && config.meta.lines) || 1);
  const zStrips = lines === 2 ? [-D.deck.stripGap / 2, D.deck.stripGap / 2] : [0];

  const xs = supportXMap(config, D);
  const xVals = Object.values(xs);
  const Y0 = D.pileCap.h + D.pileCap.baseGap;                 // body base (1.1)
  const deckTopY = Y0 + D.wall.h + D.abutmentCap.h;           // 6.8 (deck sits here)
  const colH = D.wall.h + D.abutmentCap.h - D.pierCap.h;      // pier column height (keeps deck flat)
  const memberCount = spans.reduce((m, sp) => Math.max(m, (sp.members || []).length), 0) || 1;

  // Deck surface (where the wearing coat / paint sits) + its width, from the default member.
  const dm = memberSpec(typeEntry.defaultMember);
  const dmDim = D[dm.dim] || D.pscSlab;
  const isSlabDeck = dm.part === 'pscSlab';
  const deckSurfaceY = deckTopY + (isSlabDeck ? dmDim.h : (dm.hasDeck ? D.deckSlab.h : 0));
  const memPitch = dm.dim === 'girder' ? D.girder.pitch : dm.dim === 'owg' ? D.owg.pitch : (D.pscSlab.w + D.deck.slabGap);
  const topStripW = dm.dim === 'boxGirder' ? dmDim.w : memberCount * memPitch;

  const env = { D, xs, lines, zStrips, Y0, deckTopY, colH, memberCount, deckSurfaceY, topStripW,
                sceneMid: (Math.min(...xVals) + Math.max(...xVals)) / 2 };

  supports.forEach((s, i) => buildSupport(group, s, i, supports.length, env, ctx));
  spans.forEach(span => buildSpanMembers(group, span, typeEntry, env, ctx));
  buildLinearFinishing(group, config, typeEntry, env, ctx);
  return group;
}

function buildSupport(group, s, i, n, env, ctx) {
  const isAbutment = (s.kind === 'abutment') || i === 0 || i === n - 1;
  buildFoundation(group, s, i, n, isAbutment, env, ctx);
  if (isAbutment) buildAbutmentBody(group, s, i, env, ctx);
  else buildPierBody(group, s, env, ctx);

  // delayed ring + id label
  const { D, deckTopY } = env;
  const centerX = env.xs[s.id];
  if (s.delayed) {
    PARTS.delayedRing(group, { radius: D.pileCap.d * 0.35, position: [centerX, 0.05, 0] }, ctx);
  }
  PARTS.idLabel(group, { text: s.id, position: [centerX, deckTopY + D.dirtWall.h + 2.4, 0] }, ctx);
}

function buildFoundation(group, s, i, n, isAbutment, env, ctx) {
  const { D } = env;
  const centerX = env.xs[s.id];
  const f = s.foundation || {};
  const ftype = f.type || 'Pile Foundation';

  if (ftype === 'Open Foundation') {
    PARTS.openFooting(group, {
      w: D.openFooting.w, h: D.openFooting.h, d: D.openFooting.d,
      position: [centerX, env.Y0 - D.openFooting.h / 2, 0],
      state: scaleSeqState(f.pileCap || pending(), RSC), delayed: s.delayed,
      userData: { kind: 'element', element: 'Open foundation', subElement: `Open foundation (${s.id})`, parent: s.id, activities: f.pileCap || pending() },
    }, ctx);
    return;
  }
  if (ftype === 'Well Foundation') {
    PARTS.well(group, {
      r: D.well.r, h: D.well.h, segs: D.well.segs,
      position: [centerX, -D.well.h / 2, 0],
      state: scaleSeqState(f.pileCap || pending(), RSC), delayed: s.delayed,
      userData: { kind: 'element', element: 'Well', subElement: `Well (${s.id})`, parent: s.id, activities: f.pileCap || pending() },
    }, ctx);
  } else {
    // Pile foundation: grid of piles + PCC + pile cap
    const piles = f.piles || [];
    const cols = D.pile.cols;
    const rows = Math.ceil((piles.length || 1) / cols);
    const z0 = -((rows - 1) / 2) * D.pile.dz;
    piles.forEach((pile, idx) => {
      const r = Math.floor(idx / cols), c = idx % cols;
      PARTS.pile(group, {
        r: D.pile.r, h: D.pile.h, segs: D.pile.segs,
        position: [centerX + (c - (cols - 1) / 2) * (2 * D.pile.dx), -D.pile.h / 2, z0 + r * D.pile.dz],
        state: scaleSeqState({ status: pile.status }, ['status']), delayed: s.delayed,
        userData: { kind: 'element', element: 'Pile', subElement: pile.id, parent: s.id, activities: { status: pile.status } },
      }, ctx);
    });
    PARTS.pcc(group, {
      w: D.pileCap.w + D.pcc.padXZ, h: D.pcc.h, d: D.pileCap.d + D.pcc.padXZ,
      position: [centerX, D.pcc.y, 0],
      state: scaleSeqState({ status: f.pcc }, ['status']),
      userData: { kind: 'element', element: 'Pile cap', subElement: `PCC base (${s.id})`, parent: s.id },
    }, ctx);
  }

  // Pile cap (also drawn for well foundations)
  if (ftype !== 'Open Foundation') {
    PARTS.pileCap(group, {
      w: D.pileCap.w, h: D.pileCap.h, d: D.pileCap.d,
      position: [centerX, D.pileCap.h / 2 + D.pileCap.baseGap, 0],
      state: scaleSeqState(f.pileCap || pending(), RSC), delayed: s.delayed,
      userData: {
        kind: 'element', element: 'Pile cap', subElement: `Pile cap (${s.id})`, parent: s.id,
        activities: f.pileCap || pending(), extras: { Excavation: f.excavation, Foundation: ftype },
      },
    }, ctx);
  }
}

function buildAbutmentBody(group, s, i, env, ctx) {
  const { D, Y0, deckTopY, memberCount, zStrips } = env;
  const centerX = env.xs[s.id];
  const isFirst = i === 0;
  const PC_W = D.pileCap.w, W_W = D.wall.w, DW_W = D.dirtWall.w;
  const wallCenterX = isFirst ? centerX + (PC_W / 2 - W_W / 2) : centerX - (PC_W / 2 - W_W / 2);
  const dirtCenterX = isFirst ? wallCenterX - W_W / 2 - DW_W / 2 : wallCenterX + W_W / 2 + DW_W / 2;

  const lifts = s.lifts && s.lifts.length ? s.lifts : [{ lift: 1, ...pending() }];
  const liftH = D.wall.h / lifts.length;
  lifts.forEach((lift, li) => {
    PARTS.wallLift(group, {
      w: W_W, h: liftH, d: D.wall.d,
      position: [wallCenterX, Y0 + liftH / 2 + li * liftH, 0],
      state: scaleSeqState(lift, RSC), delayed: s.delayed,
      userData: { kind: 'element', element: 'Abutment wall', subElement: `${s.id} · Lift ${lift.lift}`, parent: s.id, activities: { reinforcement: lift.reinforcement, shuttering: lift.shuttering, concreting: lift.concreting } },
    }, ctx);
  });

  const capState = scaleSeqState(s.cap || pending(), RSC);
  PARTS.abutmentCap(group, {
    w: D.abutmentCap.w, h: D.abutmentCap.h, d: D.abutmentCap.d,
    position: [wallCenterX, Y0 + D.wall.h + D.abutmentCap.h / 2, 0],
    state: capState, delayed: s.delayed,
    userData: { kind: 'element', element: 'Abutment cap', subElement: `Abutment cap (${s.id})`, parent: s.id, activities: s.cap || pending() },
  }, ctx);
  placeBearings(group, capState, wallCenterX, s.id, env, ctx);

  PARTS.dirtWall(group, {
    w: DW_W, h: D.dirtWall.h, d: D.dirtWall.d,
    position: [dirtCenterX, deckTopY + D.dirtWall.h / 2, 0],
    state: scaleSeqState(s.dirtWall || pending(), RSC), delayed: s.delayed,
    userData: { kind: 'element', element: 'Dirt wall', subElement: `Dirt wall (${s.id})`, parent: s.id, activities: s.dirtWall || pending() },
  }, ctx);
}

function buildPierBody(group, s, env, ctx) {
  const { D, Y0, colH, zStrips } = env;
  const centerX = env.xs[s.id];
  const lifts = s.lifts && s.lifts.length ? s.lifts : [{ lift: 1, ...pending() }];
  const liftH = colH / lifts.length;
  // one column per deck strip (twin-track → two columns)
  zStrips.forEach((zc, ci) => {
    lifts.forEach((lift, li) => {
      PARTS.pierColumn(group, {
        r: D.pierCol.r, h: liftH, segs: D.pierCol.segs,
        position: [centerX, Y0 + liftH / 2 + li * liftH, zc],
        state: scaleSeqState(lift, RSC), delayed: s.delayed,
        userData: { kind: 'element', element: 'Pier column', subElement: `${s.id} · Col ${ci + 1} · Lift ${lift.lift}`, parent: s.id, activities: { reinforcement: lift.reinforcement, shuttering: lift.shuttering, concreting: lift.concreting } },
      }, ctx);
    });
  });
  const capState = scaleSeqState(s.cap || pending(), RSC);
  PARTS.pierCap(group, {
    w: D.pierCap.w, h: D.pierCap.h, d: D.pierCap.d,
    position: [centerX, Y0 + colH + D.pierCap.h / 2, 0],
    state: capState, delayed: s.delayed,
    userData: { kind: 'element', element: 'Pier cap', subElement: `Pier cap (${s.id})`, parent: s.id, activities: s.cap || pending() },
  }, ctx);
  placeBearings(group, capState, centerX, s.id, env, ctx);
}

function placeBearings(group, capState, x, supportId, env, ctx) {
  if (capState !== 'done') return;
  const { D, deckTopY, memberCount, zStrips } = env;
  const pitch = D.pscSlab.w + D.deck.slabGap;
  let n = 0;
  zStrips.forEach(zc => {
    for (let k = 0; k < memberCount; k++) {
      n++;
      PARTS.bearing(group, {
        w: D.bearing.w, h: D.bearing.h, d: D.bearing.d,
        position: [x, deckTopY + D.bearing.h / 2, zc + (k - (memberCount - 1) / 2) * pitch],
        interactive: true,
        userData: { kind: 'element', element: 'Bearing/Pedestal', subElement: `Bearing/Pedestal (${supportId} · ${n})`, parent: supportId, state: 'done', activities: { status: 'done' } },
      }, ctx);
    }
  });
}

function buildSpanMembers(group, span, typeEntry, env, ctx) {
  const { D, xs, deckTopY, zStrips } = env;
  const xFrom = xs[span.from], xTo = xs[span.to];
  if (xFrom === undefined || xTo === undefined) return;
  const centerX = (xFrom + xTo) / 2;
  const spec = memberSpec(span.memberKind || typeEntry.defaultMember);
  const members = span.members || [];
  const n = members.length || 1;
  const dim = D[spec.dim] || D.pscSlab;
  const pitch = (spec.dim === 'girder') ? D.girder.pitch : (spec.dim === 'owg') ? D.owg.pitch : (D.pscSlab.w + D.deck.slabGap);
  const isSlab = spec.part === 'pscSlab';
  // Slabs sit on top of the cap; an OWG through-truss sits ON the deck (deck at its
  // bottom chord); girders/box girders hang below the deck surface.
  const onTop = isSlab || spec.part === 'owg';
  const memY = onTop ? deckTopY + dim.h / 2 : deckTopY - dim.h / 2;

  zStrips.forEach((zc, ci) => {
    members.forEach((m, k) => {
      const z = zc + (k - (n - 1) / 2) * pitch;
      const activities = {}; spec.activitiesKeys.forEach(key => { activities[key] = m[key]; });
      const extras = {}; spec.extrasKeys.forEach(key => { extras[cap(key)] = m[key]; });
      PARTS[spec.part](group, {
        w: dim.len, h: dim.h, d: dim.w,
        position: [centerX, memY, z],
        state: scaleSeqState(m, spec.order), delayed: false,
        userData: {
          kind: 'element', element: spec.element,
          subElement: `${spec.element} ${span.id}·${k + 1}${env.lines === 2 ? (ci === 0 ? ' (L)' : ' (R)') : ''}`,
          parent: span.id, activities, extras, progressOrder: spec.order, progressData: m,
        },
      }, ctx);
    });

    // Deck slab over girders
    if (spec.hasDeck) {
      const deckStat = span.deck || deriveDeck(members, spec);
      const width = n * pitch;
      PARTS.deckSlab(group, {
        w: Math.abs(xTo - xFrom) - 0.4, h: D.deckSlab.h, d: width,
        position: [centerX, deckTopY + D.deckSlab.h / 2, zc],
        state: scaleSeqState(deckStat, RSC), delayed: false,
        userData: { kind: 'element', element: 'Deck slab', subElement: `Deck slab ${span.id}`, parent: span.id, activities: deckStat },
      }, ctx);
    }
  });
}

function deriveDeck(members, spec) {
  // No explicit deck status → approximate from member completion.
  const allDone = members.length && members.every(m => scaleSeqState(m, spec.order) === 'done');
  const anyStart = members.some(m => scaleSeqState(m, spec.order) !== 'pending');
  const v = allDone ? 'done' : anyStart ? 'in-progress' : 'pending';
  return { reinforcement: v, shuttering: v === 'done' ? 'done' : 'pending', concreting: v === 'done' ? 'done' : 'pending' };
}

function buildLinearFinishing(group, config, typeEntry, env, ctx) {
  const { D, xs, sceneMid, zStrips, deckSurfaceY, topStripW } = env;
  const fin = config.finishing || {};
  const supports = config.supports || [];
  const firstId = supports[0] && supports[0].id;
  const finishing = typeEntry.finishing || [];

  if (finishing.includes('returnWall') && fin.returnWalls) {
    const { w: RW, h: RH, d: RD } = D.returnWall; const PC_W = D.pileCap.w, PC_D = D.pileCap.d;
    const byId = {}; supports.forEach(s => { byId[s.id] = s; });
    Object.entries(fin.returnWalls).forEach(([id, acts]) => {
      if (xs[id] === undefined) return;
      const isFirst = id === firstId;
      const rwX = isFirst ? xs[id] - PC_W / 2 - RW / 2 : xs[id] + PC_W / 2 + RW / 2;
      const st = scaleSeqState(acts, RSC), dl = !!(byId[id] && byId[id].delayed);
      [-1, 1].forEach(zs => PARTS.returnWall(group, {
        w: RW, h: RH, d: RD, position: [rwX, D.pileCap.h + D.pileCap.baseGap + RH / 2, zs * (PC_D / 2 - RD / 2)],
        state: st, delayed: dl,
        userData: { kind: 'element', element: 'Return wall', subElement: `Return wall (${id}) ${zs > 0 ? '+Z' : '−Z'}`, parent: id, activities: acts },
      }, ctx));
    });
  }

  if (finishing.includes('topCoat') && fin.topCoat) {
    const v = Object.values(xs); const len = (Math.max(...v) - Math.min(...v));
    zStrips.forEach(zc => PARTS.topCoat(group, {
      w: len + D.pscSlab.len - D.topCoat.inset, h: D.topCoat.h, d: topStripW,
      position: [sceneMid, deckSurfaceY + D.topCoat.y, zc],
      state: scaleSeqState(fin.topCoat, ['coalTar', 'cecriPaint']),
      userData: { kind: 'element', element: 'Top coat', subElement: 'Coal tar + Cecri paint', parent: 'Finishing', activities: null, extras: { 'Coal tar': fin.topCoat.coalTar, 'Cecri paint': fin.topCoat.cecriPaint } },
    }, ctx));
  }
}

// ════════════════════════════════════════════════════════════════
//  BOX-CULVERT FAMILY (RCC Box / Twin Box)
// ════════════════════════════════════════════════════════════════
function buildBox(config, typeEntry, ctx) {
  const D = DIMENSIONS.box;
  const group = new THREE.Group();
  const box = config.box || {};
  const cells = box.cells || typeEntry.cells || 1;              // REAL cell count from structure_details
  const cw = Number(box.cellW) > 0 ? Number(box.cellW) : D.cellW;   // REAL clear width per cell
  const ch = Number(box.cellH) > 0 ? Number(box.cellH) : D.clearH;  // REAL clear height
  const parts = box.parts || {};
  const len = box.length || D.length;
  const th = D.wall.th;
  const totalW = cells * cw + (cells + 1) * th;                 // z extent
  // state for a box piece: real DB cumulative status if a DB bridge is loaded,
  // else the synthetic status from the config.
  const st = (element, key) => {
    if (dbActive()) { const s = dbStateFor(element); if (s) return s; }
    return scaleSeqState(parts[key] || pending(), RSC);
  };
  const ud = (element, name) => ({ kind: 'element', element, subElement: `${element}`, parent: 'Box', activities: parts[name] || pending() });

  // Raft (bottom slab)
  PARTS.box(group, { w: len, h: D.raft.th, d: totalW + 2 * D.raft.overhang,
    position: [0, D.raft.th / 2, 0], state: st('Raft', 'raft'), userData: ud('Raft', 'raft') }, ctx);

  // Walls (outer + middle for twin)
  const wallY = D.raft.th + ch / 2;
  const wallXZ = [];
  for (let c = 0; c <= cells; c++) wallXZ.push(-totalW / 2 + th / 2 + c * (cw + th));
  wallXZ.forEach((z, idx) => {
    const isMiddle = idx > 0 && idx < cells;
    PARTS.box(group, { w: len, h: ch, d: th, position: [0, wallY, z],
      state: st(isMiddle ? 'Middle wall' : 'Wall', isMiddle ? 'middleWall' : (idx === 0 ? 'wall1' : 'wall2')),
      userData: ud(isMiddle ? 'Middle wall' : 'Wall', isMiddle ? 'middleWall' : (idx === 0 ? 'wall1' : 'wall2')) }, ctx);
  });

  // Top slab + wearing deck
  const topY = D.raft.th + ch;
  PARTS.box(group, { w: len, h: D.topSlab.th, d: totalW, position: [0, topY + D.topSlab.th / 2, 0],
    state: st('Top slab', 'topSlab'), userData: ud('Top slab', 'topSlab') }, ctx);
  PARTS.box(group, { w: len, h: D.deck.th, d: totalW, position: [0, topY + D.topSlab.th + D.deck.th / 2 + D.deck.y, 0],
    state: st('Box deck', 'deck'), userData: ud('Box deck', 'deck') }, ctx);

  // Haunches at inner corners (approx as small boxes), bottom + top
  const hs = D.haunch.size;
  wallXZ.forEach((z, idx) => {
    const sides = [];
    if (idx < cells) sides.push(z + th / 2 + hs / 2);   // right of this wall
    if (idx > 0) sides.push(z - th / 2 - hs / 2);        // left of this wall
    sides.forEach(zc => {
      PARTS.box(group, { w: len, h: hs, d: hs, position: [0, D.raft.th + hs / 2, zc],
        state: st('Bottom haunch', 'bottomHaunch'), userData: ud('Bottom haunch', 'bottomHaunch') }, ctx);
      PARTS.box(group, { w: len, h: hs, d: hs, position: [0, topY - hs / 2, zc],
        state: st('Top haunch', 'topHaunch'), userData: ud('Top haunch', 'topHaunch') }, ctx);
    });
  });

  // Approach / wing walls at the two ends
  if ((typeEntry.finishing || []).includes('approach') && config.finishing && config.finishing.approach) {
    const a = D.approach;
    const aState = dbActive() ? (dbStateFor('Approach wall') || scaleSeqState(config.finishing.approach, RSC)) : scaleSeqState(config.finishing.approach, RSC);
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      PARTS.box(group, { w: a.w, h: a.h, d: a.d,
        position: [sx * (len / 2 + a.w / 2), D.raft.th + a.h / 2, sz * (totalW / 2 - a.d / 2)],
        state: aState,
        userData: { kind: 'element', element: 'Approach wall', subElement: 'Approach wall', parent: 'Finishing', activities: config.finishing.approach } }, ctx);
    }));
  }

  // RCC Box + Slab: a deck slab resting above the box — distinguishes it from a plain box.
  if ((typeEntry.id || '') === 'RCC Box + Slab') {
    PARTS.box(group, {
      w: len + 2, h: 0.55, d: totalW + 1.2,
      position: [0, topY + D.topSlab.th + D.deck.th + 0.5, 0], state: 'done',
      userData: { kind: 'element', element: 'Deck slab', subElement: 'Deck slab (over box)', parent: 'Box' },
    }, ctx);
  }

  PARTS.idLabel(group, { text: config.meta.code || typeEntry.label, position: [0, topY + D.topSlab.th + 2.4, 0] }, ctx);
  return group;
}
