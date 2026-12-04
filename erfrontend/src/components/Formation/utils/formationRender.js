// formationRender.js
// Ported 1:1 from run/formation.html's <script type="module"> block.
// Pure functions only (no document/DOM access) so they're safe to call
// from a React render path. The original inlined this in the HTML file;
// splitting it out doesn't change any of the math, thresholds, or SVG
// markup produced.
import { buildConfig } from "../lib/bridge3d/adapter";
import { typeFor } from "../lib/bridge3d/types";
import { elevationSVG } from "../lib/bridge3d/elevation";

export const M_PER_ROW = 3000; // 3 km per row (overridable per render, see buildRows)
export const VBW = 1200,
  VBH = 240; // taller row: bridge lane on top, layer-based earthwork strip below
const PX0 = 84,
  PX1 = 1150; // plot area (chainage axis); right margin holds line labels
const yFL = 88; // FL datum: bridge lane sits above it, fill layers below
const scaleX = (f) => PX0 + f * (PX1 - PX0);

// ---- earthwork strip geometry (layer-based, matches the flat kind/fromM/toM/layers/qty/pct
//      rows the view-only /api/p02 now returns - one row per 25 m segment x kind) ----
const EW_FILL_BOT = VBH - 22; // fill layers reach down to here (km ruler sits below)
const EW_BLK_H = 5; // each blanket band (a touch taller than a fill layer)
const EW_CUT_H = 16; // cut = a single band above FL
const EW_LAYER_PX = 4; // FIXED max thickness per fill layer: a 1-layer/shallow segment stays thin
//   (only DEEP rows compress below this). Prevents a single layer being stretched to full row height.
const ewLayerPx = (rowMax) => Math.min(EW_LAYER_PX, (EW_FILL_BOT - yFL) / Math.max(1, rowMax));

const TYPE_MAP = {
  "RCC BOX": "RCC Box",
  BOX: "RCC Box",
  "RCC SLAB": "RCC Slab",
  SLAB: "RCC Slab",
  "COMPOSITE GIRDER": "Composite Girder",
  "PSC GIRDER": "PSC Girder",
  "PSC SLAB": "PSC Slab",
  "PSC BOX": "PSC Box",
  "STEEL GIRDER": "Composite Girder",
  OWG: "OWG",
  "PLATE GIRDER": "OWG",
};

function normType(t) {
  if (!t) return "RCC Box";
  const u = t.toUpperCase().trim();
  if (TYPE_MAP[u]) return TYPE_MAP[u];
  if (u.includes("BOX")) return "RCC Box";
  if (u.includes("COMPOSITE")) return "Composite Girder";
  if (u.includes("PSC")) return "PSC Girder";
  if (u.includes("SLAB")) return "RCC Slab";
  if (
    u.includes("OWG") ||
    u.includes("TRUSS") ||
    u.includes("STEEL") ||
    u.includes("WEB") ||
    u.includes("BOW") ||
    u.includes("BSG")
  )
    return "OWG";
  return "RCC Box";
}

function foundationFrom(el) {
  const has = (k) => el && k in el;
  if (has("Pile") || has("Pile Cap")) return "Pile Foundation";
  if (has("Well")) return "Well Foundation";
  return "Open Foundation";
}

export function selFor(b) {
  let type = normType(b.type);
  if (
    type === "RCC Box" &&
    !/box/i.test(b.type || "") &&
    /\b(BSG|OWG)\b|bow[\s-]?string|open[\s-]?web|truss|plate[\s-]?girder/i.test(
      b.structure || ""
    )
  )
    type = "OWG";
  const len = Math.max(3, b.toM - b.fromM);
  const sel = { type, code: b.structure, lines: 1, statusMode: "not-started" };
  if (type === "RCC Box" || type === "RCC Slab") {
    if (b.cells) sel.cells = Math.max(1, b.cells);
    if (b.cellW) sel.boxW = b.cellW;
    if (b.cellH) sel.boxH = b.cellH;
  } else {
    sel.spans = b.spans ? Math.max(1, b.spans) : Math.min(6, Math.max(1, Math.round(len / 28)));
    if (b.spanLen) sel.spanLength = b.spanLen;
    sel.foundation = foundationFrom(b.elements);
    sel.pilesPerAbutment = sel.foundation === "Pile Foundation" ? 6 : 0;
  }
  return sel;
}

function nest(el, x, y, w, h) {
  const vb = (el.svg.match(/viewBox="([^"]+)"/) || [, "0 0 10 10"])[1];
  const inner = el.svg.slice(el.svg.indexOf(">") + 1, el.svg.lastIndexOf("</svg>"));
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" style="overflow:visible">${inner}</svg>`;
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
const pctCol = (p) => (p >= 0.999 ? "#1b5e20" : p >= 0.9 ? "#558b2f" : p > 0 ? "#b5651d" : "#ffffff");

// `placed` is the idx -> {sel,cfg,elements,structure} lookup the click
// handler needs; the caller owns it (e.g. in a useRef) and passes it in.
export function miniFor(b, placed) {
  try {
    const sel = selFor(b);
    const cfg = buildConfig(sel);
    const t = typeFor(cfg.meta.type);
    const hasProg = b.parts && b.parts.length;
    const el = elevationSVG(cfg, t, { height: 120, stroke: 0.7, progress: hasProg ? b.elements : null });
    const idx = placed.push({ sel, cfg, elements: b.elements || {}, rows: b.parts || [], structure: b.structure,
      info: { name: b.structure, cls: b.cls, type: b.type, section: b.section, length: b.length,
              expStart: b.expStart, expFinish: b.expFinish, actStart: b.actStart, actFinish: b.actFinish } }) - 1;
    return { el, idx, aspect: el.aspect };
  } catch (e) {
    return null;
  }
}

// `rw` is the flat array of {kind:'cut'|'fill'|'blanket', fromM, toM, layers, qty, pct}
// rows the view-only /api/p02 returns for this row's chainage window (one row per
// 25 m segment x kind - see FormationService.earthworkFromView / serve_swr.py's
// _earthwork_from_view). rowMax is the tallest fill (in layers) within this row,
// used to scale the Y axis so it fills the strip below FL.
function earthworkStrip(rw, s, eRow, fx, rowMax) {
  if (!rw || !rw.length) return "";
  const layerPx = ewLayerPx(rowMax);
  const clamp = (m) => fx(Math.min(Math.max(m, s), eRow));
  let fillG = "",
    cutG = "",
    blkG = "",
    glG = "";
  rw.forEach((sg) => {
    if (sg.toM <= s || sg.fromM >= eRow) return;
    const x0 = clamp(sg.fromM),
      x1 = clamp(sg.toM),
      w = x1 - x0;
    if (w < 0.25) return;
    const X = x0.toFixed(1),
      X1 = (x1 + 0.5).toFixed(1),
      W = (w + 0.5).toFixed(1);
    const D = (k) => `data-ew="1" data-from="${sg.fromM}" data-to="${sg.toM}" data-kind="${k}"`;
    if (sg.kind === "fill") {
      // BELOW FL - embankment, one dotted line per layer
      const N = Math.max(1, sg.layers | 0),
        h = N * layerPx;
      fillG += `<rect x="${X}" y="${yFL}" width="${W}" height="${h.toFixed(1)}" fill="#ffffff" stroke="#c9a86a" stroke-width="0.4" ${D("fill")}/>`;
      for (let i = 1; i < N; i++) {
        const y = (yFL + i * layerPx).toFixed(1);
        fillG += `<line x1="${X}" y1="${y}" x2="${X1}" y2="${y}" stroke="#c9a86a" stroke-width="0.4" stroke-dasharray="2 2"/>`;
      }
      if (sg.pct > 0.01) fillG += `<rect x="${X}" y="${(yFL + h * (1 - sg.pct)).toFixed(1)}" width="${W}" height="${(h * sg.pct).toFixed(1)}" fill="#3f8f3a" opacity="0.78"/>`;
      glG += `<line x1="${X}" y1="${(yFL + h).toFixed(1)}" x2="${X1}" y2="${(yFL + h).toFixed(1)}" stroke="#7c3f16" stroke-width="1"/>`;
      fillG += `<rect x="${X}" y="${yFL}" width="${W}" height="${(EW_FILL_BOT - yFL).toFixed(1)}" fill="transparent" ${D("fill")}/>`;   // whole-column right-click target
    } else if (sg.kind === "cut") {
      // ABOVE FL - single hatched cut band
      const yTop = yFL - 3 * EW_BLK_H - EW_CUT_H;
      cutG += `<rect x="${X}" y="${yTop.toFixed(1)}" width="${W}" height="${EW_CUT_H}" fill="url(#cutHatch)" stroke="#7c3f16" stroke-width="0.4" pointer-events="all" ${D("cut")}/>`;
      if (sg.pct > 0.01) cutG += `<rect x="${X}" y="${yTop.toFixed(1)}" width="${(+W * sg.pct).toFixed(1)}" height="${EW_CUT_H}" fill="#3f8f3a" opacity="0.78" pointer-events="none"/>`;
      glG += `<line x1="${X}" y1="${yTop.toFixed(1)}" x2="${X1}" y2="${yTop.toFixed(1)}" stroke="#7c3f16" stroke-width="1"/>`;
    }
  });
  rw.forEach((sg) => {
    // BLANKET - always its layers, on top of FL
    if (sg.kind !== "blanket" || sg.toM <= s || sg.fromM >= eRow) return;
    const x0 = clamp(sg.fromM),
      x1 = clamp(sg.toM),
      w = x1 - x0;
    if (w < 0.25) return;
    const X = x0.toFixed(1),
      W = (w + 0.5).toFixed(1),
      n = Math.max(1, sg.layers | 0);
    const Db = `data-ew="1" data-from="${sg.fromM}" data-to="${sg.toM}" data-kind="blanket"`;
    for (let i = 0; i < n; i++) {
      const done = i < Math.round(n * (sg.pct || 0));
      blkG += `<rect x="${X}" y="${(yFL - (i + 1) * EW_BLK_H).toFixed(1)}" width="${W}" height="${EW_BLK_H}" fill="${done ? "#3f8f3a" : "#ffffff"}" stroke="#8d99ae" stroke-width="0.4" ${Db}/>`;
    }
    blkG += `<rect x="${X}" y="${(yFL - n * EW_BLK_H).toFixed(1)}" width="${W}" height="${(n * EW_BLK_H).toFixed(1)}" fill="transparent" ${Db}/>`;
  });
  return fillG + cutG + blkG + glG;
}

export function renderRow(row, bridgesMini, mPerRow = M_PER_ROW) {
  const { s, e, rw, rb } = row;
  const fx = (m) => scaleX((Math.min(Math.max(m, s), e) - s) / mPerRow);
  let g = "";
  g += `<rect x="${PX0}" y="0" width="${PX1 - PX0}" height="${VBH}" fill="#f8fafc"/>`;

  // per-row Y scale: the tallest fill in this row's window fills EW_FILL_BOT - yFL
  let rowMax = 1;
  (rw || []).forEach((sg) => {
    if (sg.kind === "fill" && sg.toM > s && sg.fromM < e) rowMax = Math.max(rowMax, sg.layers | 0);
  });
  const layerPx = ewLayerPx(rowMax),
    stepY = rowMax <= 6 ? 1 : rowMax <= 15 ? 3 : rowMax <= 30 ? 5 : 10;
  for (let k = 0; k <= rowMax; k += stepY) {
    const y = yFL + k * layerPx; // Y-axis: layer number, 0 at FL -> rowMax at the deepest fill
    g += `<line x1="${PX0}" y1="${y.toFixed(1)}" x2="${PX1}" y2="${y.toFixed(1)}" stroke="#eef2f6" stroke-width="0.5"/>`;
    g += `<text x="${PX0 - 3}" y="${(y + 2.4).toFixed(1)}" text-anchor="end" font-size="7" fill="#94a3b8">${k}</text>`;
  }
  const yMid = (yFL + (EW_FILL_BOT - yFL) / 2).toFixed(1);
  g += `<text x="16" y="${yMid}" font-size="8" fill="#64748b" font-weight="700" text-anchor="middle" transform="rotate(-90 16 ${yMid})">fill layers \u2193</text>`;

  g += earthworkStrip(rw, s, e, fx, rowMax);

  // FL datum line across the whole row (over the earthwork so it stays continuous)
  g += `<line x1="${PX0}" y1="${yFL}" x2="${PX1}" y2="${yFL}" stroke="#15803d" stroke-width="1.6"/>`;
  g += `<text x="${PX1 + 5}" y="${yFL + 3}" font-size="9" fill="#15803d" font-weight="800">FL</text>`;

  // de-overlapped lane of mini elevations, each with a leader line down to its true chainage
  const LANE_BOT = yFL - 34;
  const lane = rb
    .map((b) => {
      const mid = (Math.max(b.fromM, s) + Math.min(b.toM, e)) / 2;
      const mini = bridgesMini.get(b.structure);
      const asp = mini && mini.aspect ? Math.min(3.0, Math.max(1.0, mini.aspect)) : 1.5;
      const h = 34,
        w = Math.max(26, Math.min(78, h * asp));
      return { b, mini, trueX: fx(mid), w, h };
    })
    .sort((a, c) => a.trueX - c.trueX);
  let cursor = -Infinity;
  lane.forEach((it) => {
    let dx = it.trueX;
    const half = it.w / 2 + 3;
    if (dx - half < cursor) dx = cursor + half;
    if (dx + it.w / 2 > PX1) dx = PX1 - it.w / 2;
    cursor = dx + it.w / 2;
    it.dx = dx;
  });
  lane.forEach((it) => {
    const { b, mini, trueX, w, h, dx } = it;
    const by = LANE_BOT - h,
      bx = dx - w / 2,
      pct = b.structPct || 0;
    g += `<g class="bridge" data-idx="${mini ? mini.idx : -1}">`;
    g += `<circle cx="${trueX.toFixed(1)}" cy="${yFL}" r="2.6" fill="${pctCol(pct)}" stroke="#334155" stroke-width="1"/>`;
    g += `<path d="M${trueX.toFixed(1)} ${yFL} L${dx.toFixed(1)} ${LANE_BOT.toFixed(1)}" stroke="#94a3b8" stroke-width="0.8" fill="none"/>`;
    if (mini) g += nest(mini.el, bx.toFixed(1), by.toFixed(1), w.toFixed(1), h.toFixed(1));
    else g += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="${h}" fill="${pctCol(pct)}" opacity="0.85" rx="2"/>`;
    const short = (b.structure.match(/^[^(]+/) || [b.structure])[0].trim();
    g += `<text x="${dx.toFixed(1)}" y="${(by - 2).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#334155" font-weight="700">${esc(short)}${pct > 0 ? " \u00b7 " + Math.round(pct * 100) + "%" : ""}</text>`;
    g += `<rect class="hit" x="${bx.toFixed(1)}" y="${(by - 10).toFixed(1)}" width="${w}" height="${(h + 16).toFixed(1)}" fill="transparent" rx="3"/>`;
    g += `</g>`;
  });

  // km ruler ticks (every 500 m)
  for (let k = 0; k <= mPerRow; k += 500) {
    const x = scaleX(k / mPerRow);
    g += `<line x1="${x.toFixed(1)}" y1="${VBH - 16}" x2="${x.toFixed(1)}" y2="${VBH - 11}" stroke="#94a3b8" stroke-width="1"/>`;
    g += `<text x="${x.toFixed(1)}" y="${VBH - 2}" text-anchor="middle" font-size="8.5" fill="#94a3b8">${((s + k) / 1000).toFixed(1)}</text>`;
  }
  // row km label (gutter)
  g += `<text x="8" y="${yFL - 2}" font-size="11" fill="#0f172a" font-weight="800">KM ${(s / 1000).toFixed(2)}</text>`;
  g += `<text x="8" y="${yFL + 12}" font-size="9" fill="#94a3b8" font-weight="700">to ${(e / 1000).toFixed(2)}</text>`;

  return `<svg viewBox="0 0 ${VBW} ${VBH}">${g}</svg>`;
}

// Groups bridges/formation/earthwork rows into 3km chainage blocks, same
// as `main()`'s row-building loop in formation.html.
export function buildRows(data, { section, mPerRow = M_PER_ROW } = {}) {
  const allBridges = data.bridges || [],
    formation = data.formation || [],
    earthwork = data.earthwork || [];
  const picked = section && section !== "__all__";
  const bridges = picked ? allBridges.filter((b) => (b.section || "") === section) : allBridges;
  // earthwork has no section of its own — when a section is picked, keep the earthwork that falls
  // within that section's chainage range (was: hidden entirely, so earthwork vanished on section change)
  let ewShown = earthwork;
  if (picked && bridges.length) {
    const lo = Math.min(...bridges.map((b) => b.fromM));
    const hi = Math.max(...bridges.map((b) => (b.toM != null ? b.toM : b.fromM)));
    ewShown = earthwork.filter((o) => o.toM > lo && o.fromM < hi);
  }
  const all = bridges.concat(formation).concat(ewShown);
  if (!all.length) return { rows: [], bridges: allBridges, error: "No P02 structures returned." };

  const placed = [];
  const bridgesMini = new Map();
  bridges.forEach((b) => {
    const m = miniFor(b, placed);
    if (m) bridgesMini.set(b.structure, m);
  });

  const minM = Math.min(...all.map((f) => f.fromM));
  const maxM = Math.max(...all.map((f) => f.toM));
  const rows = [];
  for (let s = Math.floor(minM / mPerRow) * mPerRow; s < maxM; s += mPerRow) {
    const e = s + mPerRow;
    const rb = bridges.filter((b) => b.toM > s && b.fromM < e);
    const rf = formation.filter((f) => f.toM > s && f.fromM < e);
    const rw = ewShown.filter((o) => o.toM > s && o.fromM < e);
    if (rb.length || rf.length || rw.length) rows.push({ s, e, rb, rf, rw });
  }
  const svgRows = rows.map((r) => renderRow(r, bridgesMini, mPerRow));
  return { rows: svgRows, placed, bridges: allBridges, error: null };
}