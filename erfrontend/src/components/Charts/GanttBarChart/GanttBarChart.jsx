import React, { useMemo, useState, useCallback, useEffect } from "react";
import "./GanttBarChart.css";

import {
  normalizeGanttInput,
  statusToClass,
  layerSegments,
} from "../../../utils/normalizeGanttData";

// ================= CONSTANTS =================
const VIEWPORT_KM = 75;

// ================= GROUP BY STRUCTURE =================
function groupByStructure(rows) {
  const map = new Map();
  rows.forEach((r) => {
    if (!map.has(r.structureType)) map.set(r.structureType, []);
    map.get(r.structureType).push(r);
  });
  return map;
}

// ================= CALCULATE PROJECT BOUNDS =================
function calcBounds(rows) {
  if (!rows?.length) return { minKm: 0, maxKm: 100, totalRange: 100 };

  // Use projectFromKm/projectToKm if available on row[0], but also
  // scan all actual segment chainages so there's no empty space beyond real data.
  const projectFrom = Number(rows[0].projectFromKm ?? 0);
  const projectTo   = Number(rows[0].projectToKm   ?? 100);

  // Actual data extents from every row
  let dataMin = Infinity;
  let dataMax = -Infinity;
  rows.forEach((r) => {
    const from = Number(r.subFromKm ?? r.fromKm ?? 0);
    const to   = Number(r.subToKm   ?? r.toKm   ?? 0);
    if (from < dataMin) dataMin = from;
    if (to   > dataMax) dataMax = to;
  });

  // Use project bounds as the outer frame, but clamp to actual data
  // so the right edge never shows empty blank space
  const minKm      = projectFrom;
  const maxKm      = Math.min(projectTo, isFinite(dataMax) ? dataMax : projectTo);
  const totalRange = maxKm - minKm;

  return { minKm, maxKm, totalRange: totalRange > 0 ? totalRange : 100 };
}

// ================= POSITION % (relative to full content width) =================
function posPct(km, minKm, totalRange) {
  const clamped = Math.max(minKm, Math.min(km, minKm + totalRange));
  return ((clamped - minKm) / totalRange) * 100;
}

// ================= WIDTH % (relative to full content width) =================
function widthPct(fromKm, toKm, totalRange) {
  const diff = Math.abs(toKm - fromKm);
  let raw = (diff / totalRange) * 100;

  if (raw === 0)                        raw = 0.12;
  else if (raw > 0 && raw < 0.08)      raw = 0.18;
  else if (raw >= 0.08 && raw < 0.15)  raw = 0.25;
  else if (raw >= 0.15 && raw < 0.30)  raw = 0.40;
  else if (raw >= 0.30 && raw < 0.60)  raw = 0.60;

  return raw;
}

// ================= LEGEND =================
function Legend() {
  return (
    <div className="g-legend">
      <div className="g-legend-item">
        <div className="g-legend-color completed" />
        <span>Completed (100%)</span>
      </div>
      <div className="g-legend-item">
        <div className="g-legend-color almost-completed" />
        <span>Almost Completed (90–99%)</span>
      </div>
      <div className="g-legend-item">
        <div className="g-legend-color in-progress" />
        <span>In Progress</span>
      </div>
      <div className="g-legend-item">
        <div className="g-legend-color not-started" />
        <span>Not Started</span>
      </div>
      <div className="g-legend-item">
        <div className="g-legend-color not-awarded" />
        <span>Not Awarded</span>
      </div>
    </div>
  );
}

// ================= KM RANGE INDICATOR =================
function KmRangeIndicator({ minKm, maxKm, totalRange, viewStart, viewportKm }) {
  if (totalRange <= VIEWPORT_KM) return null;
  const viewEnd = Math.min(maxKm, viewStart + viewportKm);
  return (
    <div className="g-km-range-indicator">
      <span className="g-km-range-label">
        Showing KM {Number(viewStart).toFixed(3)} — {Number(viewEnd).toFixed(3)}
        &nbsp;&nbsp;|&nbsp;&nbsp;
        Full range: {Number(minKm).toFixed(3)} — {Number(maxKm).toFixed(3)}
        &nbsp;&nbsp;({Number(totalRange).toFixed(3)} km)
      </span>
    </div>
  );
}

// ================= CUSTOM SLIDER =================
function KmSlider({ minKm, totalRange, viewStart, setViewStart, viewportKm }) {
  if (totalRange <= VIEWPORT_KM) return null;

  const maxStart = totalRange - viewportKm;
  const pct = maxStart > 0 ? ((viewStart - minKm) / maxStart) * 100 : 0;

  const handleChange = (e) => {
    const ratio = Number(e.target.value) / 100;
    const newStart = minKm + ratio * maxStart;
    setViewStart(newStart);
  };

  return (
    <div className="g-km-slider-wrap">
      <span className="g-km-slider-label">{Number(minKm).toFixed(3)}</span>
      <input
        type="range"
        className="g-km-slider"
        min={0}
        max={100}
        step={0.01}
        value={pct}
        onChange={handleChange}
      />
      <span className="g-km-slider-label">{Number(minKm + totalRange).toFixed(3)}</span>
    </div>
  );
}

// ================= MAIN COMPONENT =================
export default function GanttBarChart({
  title = "",
  subtitle = "",
  excelData,
  dateText,
  onSegmentClick,
}) {
  const rows = useMemo(() => normalizeGanttInput(excelData), [excelData]);
  const { minKm, maxKm, totalRange } = useMemo(() => calcBounds(rows), [rows]);
  const [tip, setTip] = useState(null);
  const HIDDEN_STRUCTURE_TYPES = [];

  // ================= SCROLL / VIEWPORT STATE =================
  const needsScroll = totalRange > VIEWPORT_KM;
  const viewportKm  = needsScroll ? VIEWPORT_KM : totalRange;

  const [viewStart, setViewStart] = useState(minKm);

  useEffect(() => {
    setViewStart(minKm);
  }, [minKm]);

  // maxViewStart: when slider is at 100%, right edge of viewport == maxKm exactly (no blank space)
  const maxViewStart = maxKm - viewportKm;
  const clampedViewStart = Math.max(
    minKm,
    Math.min(viewStart, maxViewStart > minKm ? maxViewStart : minKm)
  );

  // -------------------------------------------------------
  // KEY MATH (used identically in BOTH header and rows):
  //
  //   contentWidthRatio = totalRange / viewportKm
  //     → inner div is this many times wider than its container
  //
  //   innerTranslateX (% of inner div's own width) =
  //     -( (clampedViewStart - minKm) / totalRange ) * 100
  //
  //   Applied as: transform: `translateX(${innerTranslateX}%)`
  //   on a div that is `${contentWidthRatio * 100}%` wide.
  // -------------------------------------------------------
  const contentWidthRatio = Math.max(1, totalRange / viewportKm);

  const innerTranslateX = needsScroll
    ? -((clampedViewStart - minKm) / totalRange) * 100
    : 0;

  // Shared inline style for every scrolling inner div
  const innerDivStyle = {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: `${contentWidthRatio * 100}%`,
    transform: `translateX(${innerTranslateX}%)`,
  };

  // Header inner div is relative (not absolute) but same width + transform
  const headerInnerDivStyle = {
    width: `${contentWidthRatio * 100}%`,
    transform: `translateX(${innerTranslateX}%)`,
    position: "relative",
    height: "100%",
  };

  // ================= PROJECT DATA =================
  const projectData = useMemo(() => {
    const grouped = groupByStructure(rows);
    let sn = 1;
    const result = [];

    grouped.forEach((segments, structureType) => {
      const typeUpper = String(structureType || "").toUpperCase();
      if (HIDDEN_STRUCTURE_TYPES.includes(typeUpper)) return;

      const segs = segments.map((s) => ({
        ...s,
        statusClass: statusToClass(s.status, s.progress),
        length: Math.abs(
          (s.subToKm ?? s.toKm) - (s.subFromKm ?? s.fromKm)
        ),
      }));

      result.push({
        sn: sn++,
        structureType: String(structureType || ""),
        segments: layerSegments(segs),
      });
    });

    return result;
  }, [rows]);

  // ================= LATEST DATE =================
  const latestProgressDate = useMemo(() => {
    if (!rows?.length) return "";
    const dates = rows
      .map((r) => r.progressDate)
      .filter(Boolean)
      .map((d) => new Date(d));
    if (!dates.length) return "";
    return new Date(Math.max(...dates)).toLocaleDateString("en-GB");
  }, [rows]);

  const currentDate = (() => {
    const d = new Date();
    const day   = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year  = d.getFullYear();
    return `${day}-${month}-${year}`;
  })();

  // ================= SECTIONS =================
  const sections = useMemo(() => {
    if (!rows?.length) return [];
    const map = new Map();

    rows.forEach((r) => {
      if (!r.projectSection) return;
      const from = r.subFromKm ?? r.fromKm;
      const to   = r.subToKm   ?? r.toKm;

      if (!map.has(r.projectSection)) {
        map.set(r.projectSection, { name: r.projectSection, fromKm: from, toKm: to });
      } else {
        const sec = map.get(r.projectSection);
        sec.fromKm = Math.min(sec.fromKm, from);
        sec.toKm   = Math.max(sec.toKm,   to);
      }
    });

    return Array.from(map.values()).sort((a, b) => a.fromKm - b.fromKm);
  }, [rows]);

  // ================= WHEEL SCROLL HANDLER =================
  const handleWheel = useCallback(
    (e) => {
      if (!needsScroll) return;
      e.preventDefault();
      const kmPerPx = viewportKm / 800;
      const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
      setViewStart((prev) => {
        const next = prev + delta * kmPerPx;
        return Math.max(minKm, Math.min(next, minKm + totalRange - viewportKm));
      });
    },
    [needsScroll, viewportKm, minKm, totalRange]
  );

  return (
    <div className="g-container">
      <div className="g-title">{title}</div>
      {subtitle && <div className="g-subtitle">{subtitle}</div>}
      <div className="g-header-top">
        <div className="g-title-left">{title}</div>
        <div className="g-date-right">
          As on <span>{currentDate}</span>
        </div>
      </div>

      {/* KM range indicator */}
      <KmRangeIndicator
        minKm={minKm}
        maxKm={maxKm}
        totalRange={totalRange}
        viewStart={clampedViewStart}
        viewportKm={viewportKm}
      />

      <div className="g-chart-outer" onWheel={needsScroll ? handleWheel : undefined}>
        <div className="g-chart">

          {/* ================= HEADER ================= */}
          <div className="g-header">
            <div className="g-sn-head">SN</div>
            <div className="g-desc-head">STRUCTURE TYPE</div>

            {/* CHAINAGE HEAD — clips and scrolls via transform, same as rows */}
            <div
              className="g-chainage-head"
              style={{ overflow: "hidden", position: "relative" }}
            >
              <div style={headerInnerDivStyle}>

                {/* SECTION NAMES ROW */}
                <div
                  className="g-sections-row"
                  style={{
                    position: "relative",
                    height: "24px",
                    borderBottom: "1px solid rgba(255,255,255,0.3)",
                  }}
                >
                  {sections.map((sec, i) => {
                    const left  = posPct(sec.fromKm, minKm, totalRange);
                    const width = widthPct(sec.fromKm, sec.toKm, totalRange);
                    return (
                      <div
                        key={i}
                        className="g-section-label"
                        style={{
                          position: "absolute",
                          left: `${left}%`,
                          width: `${width}%`,
                          top: 3,
                          textAlign: "center",
                          fontSize: "11px",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          color: "#fff",
                        }}
                      >
                        {sec.name}
                      </div>
                    );
                  })}
                </div>

                {/* KM LABELS ROW — start KM + each section's end KM */}
                <div
                  className="g-divider-row"
                  style={{ position: "relative", height: "22px" }}
                >
                  {/* START KM */}
                  <div
                    className="g-divider-label"
                    style={{
                      position: "absolute",
                      left: 0,
                      transform: "translateX(-100%)",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 600,
                    }}
                  >
                    {Number(minKm).toFixed(3)}
                  </div>

                  {/* SECTION END KMs */}
                  {sections.map((sec, i) => (
                    <div
                      key={i}
                      className="g-divider-label"
                      style={{
                        position: "absolute",
                        left: `${posPct(sec.toKm, minKm, totalRange)}%`,
                        transform: "translateX(-100%)",
                        color: "#fff",
                        fontSize: "11px",
                        fontWeight: 600,
                      }}
                    >
                      {Number(sec.toKm).toFixed(3)}
                    </div>
                  ))}
                </div>

              </div>
            </div>
          </div>

          {/* ================= ROWS ================= */}
          {projectData.map((row) => {
            const maxLayers =
              Math.max(...row.segments.map((s) => s.layer ?? 0)) + 1;
            const requiredHeight = Math.max(60, 35 * maxLayers);

            return (
              <div className="g-row" key={row.sn}>

                {/* SN */}
                <div className="g-sn-cell" style={{ minHeight: requiredHeight }}>
                  {row.sn}
                </div>

                {/* STRUCTURE TYPE */}
                <div className="g-desc-cell" style={{ minHeight: requiredHeight }}>
                  {row.structureType}
                </div>

                {/* TIMELINE — overflow:hidden clips; inner div pans via transform */}
                <div
                  className="g-timeline"
                  style={{
                    minHeight: requiredHeight,
                    position: "relative",
                    width: "100%",
                    overflow: "hidden",
                  }}
                >
                  {/* INNER FULL-WIDTH CONTENT */}
                  <div style={innerDivStyle}>

                    {/* SECTION BACKGROUND */}
                    {sections.map((sec, i) => (
                      <div
                        key={i}
                        style={{
                          position: "absolute",
                          left: `${posPct(sec.fromKm, minKm, totalRange)}%`,
                          width: `${widthPct(sec.fromKm, sec.toKm, totalRange)}%`,
                          top: 0,
                          bottom: 0,
                          background: i % 2 === 0 ? "#fafafa" : "#f3f3f3",
                          zIndex: 0,
                        }}
                      />
                    ))}

                    {/* SECTION DIVIDER LINES */}
                    {sections.map((sec, i) => (
                      <React.Fragment key={i}>
                        {i === 0 && (
                          <div
                            className="g-section-line"
                            style={{
                              position: "absolute",
                              left: `${posPct(sec.fromKm, minKm, totalRange)}%`,
                              top: 0,
                              bottom: 0,
                              width: "1px",
                              background: "#999",
                              zIndex: 1,
                            }}
                          />
                        )}
                        <div
                          className="g-section-line"
                          style={{
                            position: "absolute",
                            left: `${posPct(sec.toKm, minKm, totalRange)}%`,
                            top: 0,
                            bottom: 0,
                            width: "1px",
                            background: "#999",
                            zIndex: 1,
                          }}
                        />
                      </React.Fragment>
                    ))}

                    {/* SEGMENTS */}
                    {row.segments.map((seg, i) => {
                      const layer = seg.layer || 0;
                      const top   = 5 + layer * 35;

                      const from = seg.subFromKm ?? seg.fromKm;
                      const to   = seg.subToKm   ?? seg.toKm;

                      const isPoint = Math.abs(from - to) < 0.001;
                      const left    = posPct(from, minKm, totalRange);
                      const width   = widthPct(from, to, totalRange);

                      return (
                        <React.Fragment key={i}>
                          <div
                            className={`g-seg ${seg.statusClass} ${isPoint ? "g-point" : ""}`}
                            style={{
                              position: "absolute",
                              top,
                              left: `${left}%`,
                              width: isPoint ? "8px" : `${width}%`,
                              minWidth: isPoint ? "8px" : "2px",
                              zIndex: 2,
                              cursor: "pointer",
                            }}
                            onClick={() => {
                              if (
                                seg.structureType === "Land Acquisition - Core" ||
                                seg.structureType === "Land Acquisition - Non Core"
                              ) {
                                return;
                              }
                              if (typeof onSegmentClick === "function") {
                                onSegmentClick({
                                  projectId: seg.projectId,
                                  contract_id: seg.contract_id,
                                  structureType: seg.structureType,
                                  fromKm: from,
                                  toKm: to,
                                });
                              }
                            }}
                            onMouseEnter={(e) => {
                              const tooltipWidth = 380;
                              let x = e.clientX + 15;
                              let y = e.clientY - 10;

                              if (x + tooltipWidth > window.innerWidth)  x = e.clientX - tooltipWidth - 15;
                              if (x < 10)                                 x = 10;
                              if (y + 250 > window.innerHeight)           y = window.innerHeight - 260;

                              setTip({
                                x,
                                y,
                                html: `
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Contract Short Name</span>
                                    <span style="font-weight:600;">${seg.contractShortName || "NA"}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Contractor</span>
                                    <span style="font-weight:600;">${seg.contractor || "NA"}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Structure Type</span>
                                    <span style="font-weight:600;">${seg.structureType || "NA"}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Structure</span>
                                    <span style="font-weight:600;">${seg.subStructure || "NA"}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Chainage (KM)</span>
                                    <span style="font-weight:600;">${Number(from).toFixed(3)} to ${Number(to).toFixed(3)}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Status</span>
                                    <span style="font-weight:600;">${String(seg.status || "NA").toUpperCase()}</span>
                                  </div>
                                  <div style="display:flex; align-items:flex-start; padding:5px 0;">
                                    <span style="color:#888; flex:0 0 49%;">Progress</span>
                                    <span style="font-weight:600;">${(seg.progress ?? 0).toFixed(2)}%</span>
                                  </div>
                                `,
                              });
                            }}
                            onMouseMove={(e) => {
                              const tooltipWidth = 380;
                              let x = e.clientX + 15;
                              let y = e.clientY - 10;

                              if (x + tooltipWidth > window.innerWidth)  x = e.clientX - tooltipWidth - 15;
                              if (x < 10)                                 x = 10;
                              if (y + 250 > window.innerHeight)           y = window.innerHeight - 260;

                              setTip((t) => t ? { ...t, x, y } : t);
                            }}
                            onMouseLeave={() => setTip(null)}
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= KM SLIDER ================= */}
      <KmSlider
        minKm={minKm}
        totalRange={totalRange}
        viewStart={clampedViewStart}
        setViewStart={(v) =>
          setViewStart(Math.max(minKm, Math.min(v, maxKm - viewportKm)))
        }
        viewportKm={viewportKm}
      />

      <Legend />

      {/* TOOLTIP */}
      {tip && (
        <div
          className="g-tooltip"
          style={{ left: tip.x, top: tip.y }}
          dangerouslySetInnerHTML={{ __html: tip.html }}
        />
      )}
    </div>
  );
}
