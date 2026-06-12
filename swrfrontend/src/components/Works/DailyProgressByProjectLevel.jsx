import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { API_BASE_URL } from "../../config";

// ─── Tokens ────────────────────────────────────────────────────────────────────
const T = {
  blue50:    "#E6F1FB",
  blue100:   "#C2D9F5",
  blue600:   "#185FA5",
  blue700:   "#124D8A",
  blue800:   "#0C447C",
  green50:   "#EAF3DE",
  green700:  "#3B6D11",
  green800:  "#27500A",
  purple50:  "#EEEDFE",
  purple800: "#3C3489",
  amber50:   "#FAEEDA",
  amber800:  "#633806",
  gray50:    "#F8FAFC",
  gray100:   "#F1F5F9",
  gray200:   "#E2E8F0",
  gray400:   "#94A3B8",
  gray600:   "#475569",
  gray800:   "#1E293B",
  border:    "#E2E8F0",
  radius:    "12px",
  radiusSm:  "8px",
  radiusXs:  "6px",
};

// ─── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (val) => {
  if (val === null || val === undefined || val === "") return null;
  const n = parseFloat(val);
  if (isNaN(n) || n === 0) return null;
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const fmtDate = (val) =>
  val ? new Date(val).toLocaleDateString("en-GB").replace(/\//g, "-") : "—";

const Dash = () => <span style={{ color: T.gray400 }}>—</span>;

const Pill = ({ bg, color, children, size = "sm" }) => (
  <span style={{
    display: "inline-block", background: bg, color,
    fontSize: size === "sm" ? 11 : 12,
    padding: size === "sm" ? "2px 8px" : "3px 10px",
    borderRadius: 20, fontWeight: 600, whiteSpace: "nowrap",
    letterSpacing: "0.02em",
  }}>{children}</span>
);

const Badge = ({ count }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 4,
    background: T.blue50, color: T.blue600,
    fontSize: 12, padding: "4px 12px", borderRadius: 20,
    fontWeight: 600, border: `1px solid ${T.blue100}`,
  }}>
    <span style={{
      width: 16, height: 16, borderRadius: "50%",
      background: T.blue600, color: "#fff",
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      fontSize: 10, fontWeight: 700,
    }}>{count}</span>
    {count === 1 ? "Structure" : "Structures"}
  </span>
);

const NUMBER_KEYS = new Set([
  "scope", "planned_till_date", "actual_till_date",
  "asking_rate_per_day", "actual_for_the_day", "cum_actual",
]);

const INIT_COLUMNS = [
  { key: "section",              label: "Section" },
  { key: "activity_display",     label: "Activity" },
  { key: "structure",            label: "Structure" },
  { key: "unit",                 label: "Unit" },
  { key: "scope",                label: "Scope" },
  { key: "planned_till_date",    label: "Planned Till Date" },
  { key: "actual_till_date",     label: "Actual Till Date" },
  { key: "asking_rate_per_day",  label: "Asking Rate / Day" },
  { key: "actual_for_the_day",   label: "Actual For Day" },
  { key: "cum_actual",           label: "Cum. Actual" },
  { key: "tdc",                  label: "TDC" },
];

// ─── Inner table column definitions ───────────────────────────────────────────
const INNER_COLS = [
  { key: "structure",            label: "Structure",          align: "left"  },
  { key: "unit",                 label: "Unit",               align: "center"},
  { key: "scope",                label: "Scope",              align: "right" },
  { key: "planned_till_date",    label: "Planned Till Date",  align: "right" },
  { key: "actual_till_date",     label: "Actual Till Date",   align: "right" },
  { key: "asking_rate_per_day",  label: "Asking Rate / Day",  align: "right" },
  { key: "actual_for_the_day",   label: "Actual For Day",     align: "right" },
  { key: "cum_actual",           label: "Cum. Actual",        align: "right" },
  { key: "tdc",                  label: "TDC",                align: "center"},
];

// ─── Shared styles ─────────────────────────────────────────────────────────────
const outerTh = (align = "left", extra = {}) => ({
  padding: "13px 16px",
  fontSize: 11,
  fontWeight: 700,
  color: "#fff",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  background: T.blue600,
  textAlign: align,
  whiteSpace: "nowrap",
  borderRight: "1px solid rgba(255,255,255,0.12)",
  ...extra,
});

const innerTh = (align = "left") => ({
  padding: "9px 14px",
  fontSize: 11,
  fontWeight: 700,
  color: T.blue700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  background: "#EBF4FF",
  textAlign: align,
  whiteSpace: "nowrap",
  borderBottom: `2px solid ${T.blue100}`,
  borderRight: `1px solid ${T.blue100}`,
});

const innerTd = (align = "left", extra = {}) => ({
  padding: "10px 14px",
  fontSize: 13,
  textAlign: align,
  borderBottom: `1px solid ${T.border}`,
  borderRight: `1px solid ${T.border}`,
  color: T.gray800,
  whiteSpace: "nowrap",
  ...extra,
});

export default function DailyProgressByProjectLevel() {

  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const [expandedRows, setExpandedRows] = useState({});

  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const projectName = sessionStorage.getItem("projectName");
    const id = last && last !== "execution-overview"
      ? last : sessionStorage.getItem("projectId");
    saveRouteTitle(
      location.pathname,
      id ? `Daily Progress Report - ${projectName}` : "Daily Progress Report"
    );
  }, [location.pathname, saveRouteTitle]);

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(false);
  const projectId = sessionStorage.getItem("projectId");

  const [columns, setColumns] = useState(INIT_COLUMNS);
  const [visibleColumns, setVisibleColumns] = useState(() =>
    Object.fromEntries(INIT_COLUMNS.map((c) => [c.key, true]))
  );
  const filteredColumns = columns.filter((c) => visibleColumns[c.key]);

  // ─── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = async (date) => {
    try {
      setLoading(true);
      setData([]);
      const res = await axios.get(`${API_BASE_URL}/execution/daily-progress`, {
        params: { date, projectId },
      });
      setData(res.data || []);
    } catch (err) {
      console.error("Error fetching data:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDate && projectId) fetchData(selectedDate);
  }, [selectedDate, projectId]);

  // ─── Exports ─────────────────────────────────────────────────────────────────
  const exportExcel = () => {
    const rows = data.map((row) => {
      const obj = {};
      filteredColumns.forEach((col) => { obj[col.label] = row[col.key]; });
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Daily Progress");
    XLSX.writeFile(wb, `Daily_Progress_${selectedDate}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF("landscape");
    doc.setFontSize(16);
    doc.text(`Daily Progress Report - ${selectedDate}`, 14, 15);
    autoTable(doc, {
      startY: 25,
      head: [filteredColumns.map((c) => c.label)],
      body: data.map((row) =>
        filteredColumns.map((c) => {
          if (c.key === "tdc" && row[c.key]) return fmtDate(row[c.key]);
          return row[c.key];
        })
      ),
      styles: { fontSize: 8, halign: "center", valign: "middle", lineWidth: 0.3, lineColor: [180,180,180] },
      headStyles: { fillColor: [24, 95, 165], textColor: [255,255,255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245,245,245] },
      tableLineColor: [180,180,180], tableLineWidth: 0.2,
    });
    doc.save(`Daily_Progress_${selectedDate}.pdf`);
  };

  // ─── Group data ──────────────────────────────────────────────────────────────
  const buildGroupedRows = () => {
    const grouped = {};
    data.forEach((item) => {
      const section  = item.section || "Unknown";
      const activity = item.structure_type || "Unknown";
      const unit     = item.unit || "—";
      const key = `${section}_${activity}_${unit}`;
      if (!grouped[key]) grouped[key] = { section, activity, unit, rows: [] };
      grouped[key].rows.push(item);
    });
    return Object.values(grouped);
  };

  const toggleRow = (key) =>
    setExpandedRows((prev) => ({ ...prev, [key]: !prev[key] }));

  const groupedRows = data.length ? buildGroupedRows() : [];

  // ─── Render inner cell value ──────────────────────────────────────────────────
  const renderInnerCell = (col, row) => {
    const val = row[col.key];
    if (col.key === "tdc") return fmtDate(val);
    if (col.key === "unit")
      return <Pill bg={T.blue50} color={T.blue600}>{val || "—"}</Pill>;
    if (col.key === "actual_till_date") {
      const f = fmt(val);
      return f ? <Pill bg={T.green50} color={T.green800}>{f}</Pill> : <Dash />;
    }
    if (col.key === "actual_for_the_day") {
      const f = fmt(val);
      return f ? <Pill bg={T.purple50} color={T.purple800}>{f}</Pill> : <Dash />;
    }
    if (NUMBER_KEYS.has(col.key)) {
      const f = fmt(val);
      return f ? f : <Dash />;
    }
    return val || "—";
  };

  // ─── Summary stats ────────────────────────────────────────────────────────────
  const totalActivities = groupedRows.length;
  const totalStructures = groupedRows.reduce((s, g) => s + g.rows.length, 0);
  const totalScope      = groupedRows.reduce(
    (s, g) => s + g.rows.reduce((a, r) => a + (parseFloat(r.scope) || 0), 0), 0
  );
  
  const totalActualTillDate = groupedRows.reduce(
    (s, g) =>
      s +
      g.rows.reduce(
        (a, r) => a + (parseFloat(r.actual_till_date) || 0),
        0
      ),
    0
  );
  const totalActualForTheDay     = groupedRows.reduce(
    (s, g) => s + g.rows.reduce((a, r) => a + (parseFloat(r.actual_for_the_day) || 0), 0), 0
  );
  const totalDailyProgressPercent     = groupedRows.reduce(
    (s, g) => s + g.rows.reduce((a, r) => a + (parseFloat(r.daily_progress_percent) || 0), 0), 0
  );

  return (
    <Dashboard>
      <div style={{ padding: "20px 24px", minHeight: "100vh", background: "#F0F2F5" }}>

        {/* ── Header ── */}
        <div style={{
          background: "#fff",
          border: `1px solid ${T.border}`,
          borderRadius: T.radius,
          padding: "18px 22px",
          display: "flex", alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap", gap: 14,
          marginBottom: 14,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* Blue accent bar */}
            <div style={{ width: 4, height: 40, borderRadius: 4, background: T.blue600, flexShrink: 0 }} />
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: T.gray800, margin: 0, letterSpacing: "-0.01em" }}>
                Daily Progress Report
              </h2>
              <div style={{ fontSize: 13, color: T.gray600, marginTop: 3 }}>
                Report date:&nbsp;
                <strong style={{ color: T.blue600 }}>
                  {new Date(selectedDate).toLocaleDateString("en-GB")}
                </strong>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                fontSize: 13, padding: "7px 11px", borderRadius: T.radiusSm,
                border: `1px solid ${T.border}`, background: T.gray50, color: T.gray800,
                outline: "none",
              }}
            />
            <button onClick={exportExcel} style={{
              fontSize: 12, padding: "8px 16px", borderRadius: T.radiusSm,
              background: T.green700, color: "#fff", border: "none",
              cursor: "pointer", fontWeight: 600, letterSpacing: "0.02em",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              <span style={{ fontSize: 14 }}>↓</span> Export Excel
            </button>
            <button onClick={exportPDF} style={{
              fontSize: 12, padding: "8px 16px", borderRadius: T.radiusSm,
              background: "#B91C1C", color: "#fff", border: "none",
              cursor: "pointer", fontWeight: 600, letterSpacing: "0.02em",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              <span style={{ fontSize: 14 }}>↓</span> Export PDF
            </button>
          </div>
        </div>

        {/* ── Summary stat cards ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 14 }}>
          {[
            { label: "Total Activities", value: totalActivities, color: T.blue600, bg: T.blue50 },
            { label: "Total Structures", value: totalStructures, color: T.green700, bg: T.green50 },
            { label: "Total Scope",      value: fmt(totalScope) || "0.00", color: "#7C3AED", bg: "#F5F3FF" },
          ].map((s) => (
            <div key={s.label} style={{
              background: "#fff", border: `1px solid ${T.border}`,
              borderRadius: T.radius, padding: "14px 18px",
              display: "flex", alignItems: "center", gap: 14,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: T.radiusSm,
                background: s.bg, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 20, fontWeight: 800, color: s.color, flexShrink: 0,
              }}>
                {typeof s.value === "number" ? s.value : "∑"}
              </div>
              <div>
                <div style={{ fontSize: 11, color: T.gray400, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase" }}>
                  {s.label}
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: T.gray800, marginTop: 2 }}>
                  {s.value}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Column selector ── */}
        <div style={{
          background: "#fff", border: `1px solid ${T.border}`,
          borderRadius: T.radius, padding: "11px 18px",
          display: "flex", flexWrap: "wrap", gap: "8px 20px",
          marginBottom: 12, fontSize: 12.5, color: T.gray600,
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: T.gray400, letterSpacing: "0.07em", textTransform: "uppercase", alignSelf: "center", marginRight: 4 }}>
            Columns
          </span>
          {columns.map((col) => (
            <label key={col.key} style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", userSelect: "none" }}>
              <input
                type="checkbox"
                checked={visibleColumns[col.key]}
                onChange={() => setVisibleColumns((prev) => ({ ...prev, [col.key]: !prev[col.key] }))}
                style={{ accentColor: T.blue600, width: 14, height: 14 }}
              />
              <span>{col.label}</span>
            </label>
          ))}
        </div>

        {/* ── Main table ── */}
        <div style={{
          background: "#fff",
          border: `1px solid ${T.border}`,
          borderRadius: T.radius,
          overflow: "hidden",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}>
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", tableLayout: "auto" }}>

              <thead>
                <tr>
                  <th style={outerTh("left",  { width: 28, padding: "13px 8px 13px 16px" })} />
                  <th style={outerTh("left")}>Section</th>
                  <th style={outerTh("left")}>Activity</th>
                  <th style={outerTh("center")}>Unit</th>
                  <th style={outerTh("center")}>Structures</th>
                  <th style={outerTh("right")}>Total Scope</th>
                  <th style={outerTh("right")}>Total Actual Till Date</th>
                  <th style={outerTh("right")}>Total Actual For The Day</th>
                  <th style={outerTh("right")}>Total Daily Progress %</th>
                  <th style={outerTh("center", { borderRight: "none" })}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 48, textAlign: "center", color: T.gray400, fontSize: 14 }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                        <div style={{ fontSize: 28 }}>⏳</div>
                        Loading data…
                      </div>
                    </td>
                  </tr>
                ) : groupedRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 48, textAlign: "center", color: T.gray400, fontSize: 14 }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                        <div style={{ fontSize: 28 }}>📭</div>
                        No data available for this date.
                      </div>
                    </td>
                  </tr>
                ) : (
                  groupedRows.map((group, index) => {
                    const rowKey  = `${group.section}_${group.activity}_${group.unit}`;
                    const expanded = !!expandedRows[rowKey];
                    const totalScope = group.rows.reduce((s, r) => s + (parseFloat(r.scope) || 0), 0);
                    const totalActualTillDate = group.rows.reduce(
                        (s, r) => s + (parseFloat(r.actual_till_date) || 0),
                        0
                      );

                      const totalActualForTheDay = group.rows.reduce(
                        (s, r) => s + (parseFloat(r.actual_for_the_day) || 0),
                        0
                      );

                      const totalDailyProgressPercent =
                        totalScope > 0
                          ? (totalActualTillDate / totalScope) * 100
                          : 0;
                    const isEven = index % 2 === 0;

                    return (
                      <React.Fragment key={rowKey}>

                        {/* ── Group summary row ── */}
                        <tr
                          onClick={() => toggleRow(rowKey)}
                          style={{
                            background: expanded ? T.blue50 : (isEven ? "#fff" : T.gray50),
                            cursor: "pointer",
                            borderBottom: expanded ? "none" : `1px solid ${T.border}`,
                            transition: "background 0.15s",
                          }}
                          onMouseEnter={(e) => { if (!expanded) e.currentTarget.style.background = "#EFF6FF"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = expanded ? T.blue50 : (isEven ? "#fff" : T.gray50); }}
                        >
                          {/* Chevron */}
                          <td style={{ padding: "14px 8px 14px 16px", verticalAlign: "middle", width: 28 }}>
                            <div style={{
                              width: 22, height: 22, borderRadius: "50%",
                              background: expanded ? T.blue600 : T.gray200,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              transition: "background 0.15s",
                            }}>
                              <span style={{
                                fontSize: 12, color: expanded ? "#fff" : T.gray600,
                                lineHeight: 1, transform: expanded ? "rotate(90deg)" : "none",
                                display: "inline-block", transition: "transform 0.2s",
                                marginLeft: expanded ? 0 : 1,
                              }}>▶</span>
                            </div>
                          </td>

                          {/* Section */}
                          <td style={{ padding: "14px 16px", fontSize: 13.5, color: T.gray800, verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ width: 3, height: 18, borderRadius: 2, background: T.blue600, flexShrink: 0 }} />
                              <span style={{ fontWeight: 600 }}>{group.section}</span>
                            </div>
                          </td>

                          {/* Activity */}
                          <td style={{ padding: "14px 16px", fontSize: 13.5, fontWeight: 600, color: T.gray800, verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            {group.activity}
                          </td>

                          {/* Unit */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            {group.unit}
                          </td>

                          {/* Structures badge */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            <Badge count={group.rows.length} />
                          </td>

                          {/* Total scope */}
                          <td style={{ padding: "14px 16px", textAlign: "right", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            <span style={{ fontSize: 14, fontWeight: 700, color: T.gray800, letterSpacing: "-0.01em" }}>
                              {fmt(totalScope) || <Dash />}
                            </span>
                          </td>

                          {/* Actual Till Date */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            {totalActualTillDate > 0 ? (
                              <Pill bg={T.green50} color={T.green800} size="md">
                                {fmt(totalActualTillDate)}
                              </Pill>
                            ) : (
                              <Dash />
                            )}
                          </td>

                          {/* Actual For The Day */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            {totalActualForTheDay > 0 ? (
                              <Pill bg={T.green50} color={T.green800} size="md">
                                {fmt(totalActualForTheDay)}
                              </Pill>
                            ) : (
                              <Dash />
                            )}
                          </td>

                          {/* Daily Progress % */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle", borderRight: `1px solid ${T.border}` }}>
                            {totalDailyProgressPercent > 0 ? (
                              <Pill bg={T.green50} color={T.green800} size="md">
                                {fmt(totalDailyProgressPercent) + " %"}
                              </Pill>
                            ) : (
                              <Dash />
                            )}
                          </td>

                          {/* Action button */}
                          <td style={{ padding: "14px 16px", textAlign: "center", verticalAlign: "middle" }}>
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleRow(rowKey); }}
                              style={{
                                padding: "6px 18px",
                                borderRadius: 20,
                                border: `1.5px solid ${expanded ? T.blue600 : T.border}`,
                                background: expanded ? T.blue600 : "#fff",
                                color: expanded ? "#fff" : T.blue600,
                                fontSize: 12, fontWeight: 700,
                                cursor: "pointer", transition: "all 0.15s",
                                letterSpacing: "0.03em",
                                minWidth: 70,
                              }}
                            >
                              {expanded ? "Hide" : "View"}
                            </button>
                          </td>
                        </tr>

                        {/* ── Expanded detail rows ── */}
                        {expanded && (
                          <tr>
                            <td colSpan={10} style={{
                              padding: "0 0 0 32px",
                              background: "#F8FAFD",
                              borderBottom: `2px solid ${T.blue100}`,
                            }}>
                              <div style={{ padding: "14px 16px 14px 0" }}>
                                <div style={{
                                  border: `1px solid ${T.blue100}`,
                                  borderRadius: T.radiusSm,
                                  overflow: "hidden",
                                  boxShadow: "0 1px 4px rgba(24,95,165,0.07)",
                                }}>
                                  <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
                                    <thead>
                                      <tr>
                                        {INNER_COLS.map((col, ci) => (
                                          <th
                                            key={col.key}
                                            style={{
                                              ...innerTh(col.align),
                                              borderRight: ci === INNER_COLS.length - 1 ? "none" : undefined,
                                            }}
                                          >
                                            {col.label}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {group.rows.map((row, ri) => (
                                        <tr
                                          key={ri}
                                          style={{ background: ri % 2 === 1 ? T.gray50 : "#fff" }}
                                          onMouseEnter={(e) => { e.currentTarget.style.background = T.blue50; }}
                                          onMouseLeave={(e) => { e.currentTarget.style.background = ri % 2 === 1 ? T.gray50 : "#fff"; }}
                                        >
                                          {INNER_COLS.map((col, ci) => (
                                            <td
                                              key={col.key}
                                              style={{
                                                ...innerTd(col.align),
                                                borderRight: ci === INNER_COLS.length - 1 ? "none" : undefined,
                                                fontWeight: col.key === "structure" ? 500 : 400,
                                              }}
                                            >
                                              {renderInnerCell(col, row)}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}

                      </React.Fragment>
                    );
                  })
                )}
              </tbody>

            </table>
          </div>

          {/* ── Table footer ── */}
          {groupedRows.length > 0 && (
            <div style={{
              padding: "10px 20px",
              borderTop: `1px solid ${T.border}`,
              background: T.gray50,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <span style={{ fontSize: 12, color: T.gray400 }}>
                Showing <strong style={{ color: T.gray600 }}>{groupedRows.length}</strong> activities
                &nbsp;·&nbsp;
                <strong style={{ color: T.gray600 }}>{totalStructures}</strong> total structures
              </span>
              <span style={{ fontSize: 12, color: T.gray400 }}>
                Date: <strong style={{ color: T.blue600 }}>
                  {new Date(selectedDate).toLocaleDateString("en-GB")}
                </strong>
              </span>
            </div>
          )}

        </div>
      </div>
    </Dashboard>
  );
}