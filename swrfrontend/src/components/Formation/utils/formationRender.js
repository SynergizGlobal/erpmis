// formationRender.js
// Ported 1:1 from run/formation.html's <script type="module"> block.
// Pure functions only (no document/DOM access) so they're safe to call
// from a React render path. The original inlined this in the HTML file;
// splitting it out doesn't change any of the math, thresholds, or SVG
// markup produced.
import { buildConfig } from "../lib/bridge3d/adapter";
import { typeFor } from "../lib/bridge3d/types";
import { elevationSVG } from "../lib/bridge3d/elevation";

export const M_PER_ROW = 3000; // 3 km per row
export const VBW = 1200,
  VBH = 200;
const PX0 = 84,
  PX1 = 1150; // plot area (chainage axis); right margin holds line labels
const yFL = 84,
  yBlanket = 92,
  yGLbase = 150,
  GLamp = 12;
const scaleX = (f) => PX0 + f * (PX1 - PX0);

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

const gl = (m) => yGLbase + GLamp * (Math.sin(m * 0.0009) * 0.6 + Math.sin(m * 0.0031 + 2.1) * 0.4);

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
    const idx = placed.push({ sel, cfg, elements: b.elements || {}, rows: b.parts || [], structure: b.structure }) - 1;
    return { el, idx, aspect: el.aspect };
  } catch (e) {
    return null;
  }
}

const EW_H = 26;
function earthworkStrip(rw, s, eRow, fx) {
  if (!rw || !rw.length) return "";
  let g = "";
  const clamp = (m) => fx(Math.min(Math.max(m, s), eRow));
  const yb = yFL + EW_H;
  rw.forEach((o) =>
    (o.segments || []).forEach((sg) => {
      if (sg.toM <= s || sg.fromM >= eRow) return;
      const x0 = clamp(sg.fromM),
        x1 = clamp(sg.toM),
        w = x1 - x0;
      if (w < 0.6) return;
      const pct = Math.max(0, Math.min(1, sg.pct || 0)),
        xp = x0 + w * pct,
        bat = Math.min(w / 2 - 0.4, 6);
      if (sg.kind === "fill") {
        g += `<polygon points="${x0.toFixed(1)},${yFL} ${x1.toFixed(1)},${yFL} ${(x1 - bat).toFixed(1)},${yb} ${(x0 + bat).toFixed(1)},${yb}" fill="#d9b981" stroke="#b0925a" stroke-width="0.7"/>`;
        if (pct > 0.01) g += `<rect x="${x0.toFixed(1)}" y="${yFL}" width="${(xp - x0).toFixed(1)}" height="${EW_H}" fill="#8faf79" opacity="0.85"/>`;
        if (w > 30) g += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(yFL + 15).toFixed(1)}" text-anchor="middle" font-size="7" fill="#6b4f1f" font-weight="800">\u25b2Fill ${Math.round(pct * 100)}%</text>`;
      } else if (sg.kind === "cut") {
        g += `<polygon points="${(x0 + bat).toFixed(1)},${yFL} ${(x1 - bat).toFixed(1)},${yFL} ${x1.toFixed(1)},${yb} ${x0.toFixed(1)},${yb}" fill="url(#cutHatch)" stroke="#7c5a3a" stroke-width="0.7"/>`;
        if (pct > 0.01) g += `<rect x="${x0.toFixed(1)}" y="${yFL}" width="${(xp - x0).toFixed(1)}" height="${EW_H}" fill="#8faf79" opacity="0.8"/>`;
        if (w > 30) g += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(yFL + 15).toFixed(1)}" text-anchor="middle" font-size="7" fill="#4a331c" font-weight="800">\u25bcCut ${Math.round(pct * 100)}%</text>`;
      }
    })
  );
  rw.forEach((o) => {
    if (!o.hasBlanket) return;
    const x0 = clamp(o.fromM),
      x1 = clamp(o.toM);
    if (x1 - x0 < 0.6) return;
    const bp = Math.max(0, Math.min(1, o.blanketPct || 0));
    g += `<rect x="${x0.toFixed(1)}" y="${(yFL - 4).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="3.4" fill="#8d99ae" opacity="0.8"/>`;
    if (bp > 0.01) g += `<rect x="${x0.toFixed(1)}" y="${(yFL - 4).toFixed(1)}" width="${((x1 - x0) * bp).toFixed(1)}" height="3.4" fill="#558b2f"/>`;
  });
  rw.forEach((o) => {
    if (!((o.segments && o.segments.length) || o.hasBlanket)) return;
    const x0 = clamp(o.fromM),
      x1 = clamp(o.toM);
    if (x1 - x0 < 90) return;
    const ss = o.sideSlope ? `side-slope 1:${o.sideSlope}` : "side-slope 1:2 (std)";
    g += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(yb + 8).toFixed(1)}" text-anchor="middle" font-size="6.8" fill="#8a7a55" font-weight="700">${ss}</text>`;
  });
  return g;
}

export function renderRow(row, bridgesMini) {
  const { s, e, rw, rb } = row;
  const fx = (m) => scaleX((Math.min(Math.max(m, s), e) - s) / M_PER_ROW);
  let g = "";
  g += `<rect x="${PX0}" y="0" width="${PX1 - PX0}" height="${VBH}" fill="#f8fafc"/>`;
  g += earthworkStrip(rw, s, e, fx);
  let glPath = "";
  for (let x = PX0; x <= PX1; x += 16) {
    const m = s + ((x - PX0) / (PX1 - PX0)) * M_PER_ROW;
    glPath += (x === PX0 ? "M" : "L") + x.toFixed(1) + " " + gl(m).toFixed(1) + " ";
  }
  g += `<path d="${glPath}" fill="none" stroke="#7c3f16" stroke-width="1.3" stroke-dasharray="5 3" opacity="0.75"/>`;
  g += `<line x1="${PX0}" y1="${yFL}" x2="${PX1}" y2="${yFL}" stroke="#15803d" stroke-width="1.6"/>`;
  g += `<text x="${PX1 + 5}" y="${yFL + 3}" font-size="9" fill="#15803d" font-weight="800">FL</text>`;
  g += `<text x="${PX1 + 5}" y="${yBlanket + 8}" font-size="7.5" fill="#64748b" font-weight="700">Blkt</text>`;
  g += `<text x="${PX1 + 5}" y="${yGLbase + 3}" font-size="9" fill="#7c3f16" font-weight="800">GL</text>`;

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
    const by = yFL - 12 - h,
      bx = dx - w / 2;
    g += `<g class="bridge" data-idx="${mini ? mini.idx : -1}">`;
    g += `<circle cx="${trueX.toFixed(1)}" cy="${yFL}" r="2.6" fill="${pctCol(b.structPct)}" stroke="#64748b" stroke-width="1"/>`;
    g += `<path d="M${trueX.toFixed(1)} ${yFL} L${dx.toFixed(1)} ${(by + h).toFixed(1)}" stroke="#94a3b8" stroke-width="0.8" fill="none"/>`;
    if (mini) g += nest(mini.el, bx.toFixed(1), by.toFixed(1), w.toFixed(1), h.toFixed(1));
    else g += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="${h}" fill="${pctCol(b.structPct)}" stroke="#c8cdd6" stroke-width="0.6" opacity="0.85" rx="2"/>`;
    const short = (b.structure.match(/^[^(]+/) || [b.structure])[0].trim();
    g += `<text x="${dx.toFixed(1)}" y="${(by - 2).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#334155" font-weight="700">${esc(short)} \u00b7 ${Math.round((b.structPct || 0) * 100)}%</text>`;
    g += `<rect class="hit" x="${bx.toFixed(1)}" y="${(by - 10).toFixed(1)}" width="${w}" height="${(h + 16).toFixed(1)}" fill="transparent" rx="3"/>`;
    g += `</g>`;
  });

  for (let k = 0; k <= M_PER_ROW; k += 500) {
    const x = scaleX(k / M_PER_ROW);
    g += `<line x1="${x.toFixed(1)}" y1="${VBH - 16}" x2="${x.toFixed(1)}" y2="${VBH - 11}" stroke="#94a3b8" stroke-width="1"/>`;
    g += `<text x="${x.toFixed(1)}" y="${VBH - 2}" text-anchor="middle" font-size="8.5" fill="#94a3b8">${((s + k) / 1000).toFixed(1)}</text>`;
  }
  g += `<text x="8" y="${yFL - 2}" font-size="11" fill="#0f172a" font-weight="800">KM ${(s / 1000).toFixed(2)}</text>`;
  g += `<text x="8" y="${yFL + 12}" font-size="9" fill="#94a3b8" font-weight="700">to ${(e / 1000).toFixed(2)}</text>`;

  return `<svg viewBox="0 0 ${VBW} ${VBH}">${g}</svg>`;
}

// Groups bridges/formation/earthwork rows into 3km chainage blocks, same
// as `main()`'s row-building loop in formation.html.
export function buildRows(data) {
  const bridges = data.bridges || [],
    formation = data.formation || [],
    earthwork = data.earthwork || [];
  const all = bridges.concat(formation).concat(earthwork);
  if (!all.length) return { rows: [], bridges, error: "No P02 structures returned." };

  const placed = [];
  const bridgesMini = new Map();
  bridges.forEach((b) => {
    const m = miniFor(b, placed);
    if (m) bridgesMini.set(b.structure, m);
  });

  const minM = Math.min(...all.map((f) => f.fromM));
  const maxM = Math.max(...all.map((f) => f.toM));
  const rows = [];
  for (let s = Math.floor(minM / M_PER_ROW) * M_PER_ROW; s < maxM; s += M_PER_ROW) {
    const e = s + M_PER_ROW;
    const rb = bridges.filter((b) => b.toM > s && b.fromM < e);
    const rf = formation.filter((f) => f.toM > s && f.fromM < e);
    const rw = earthwork.filter((o) => o.toM > s && o.fromM < e);
    if (rb.length || rf.length || rw.length) rows.push({ s, e, rb, rf, rw });
  }
  const svgRows = rows.map((r) => renderRow(r, bridgesMini));
  return { rows: svgRows, placed, bridges, error: null };
}
