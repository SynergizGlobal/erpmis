import React, { useState, useEffect } from "react";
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
  blue50: "#E6F1FB",
  blue100: "#C2D9F5",
  blue600: "#185FA5",
  blue700: "#124D8A",
  blue800: "#0C447C",

  green50: "#EAF3DE",
  green700: "#3B6D11",
  green800: "#27500A",

  purple50: "#EEEDFE",
  purple800: "#3C3489",

  gray50: "#F8FAFC",
  gray100: "#F1F5F9",
  gray200: "#E2E8F0",
  gray400: "#94A3B8",
  gray600: "#475569",
  gray800: "#1E293B",

  border: "#E2E8F0",

  radius: "14px",
  radiusSm: "8px",
};

// ─── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (val) => {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  if (isNaN(n)) return null;
  return n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const fmtDate = (val) =>
  val
    ? new Date(val).toLocaleDateString("en-GB").replace(/\//g, "-")
    : "—";

// local date (toISOString() gives the UTC date, which is "yesterday" before 5:30 AM IST)
const todayLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .split("T")[0];
};

// groups are { activity, sections: { [name]: { section, rows } } }
const getAllRows = (group) =>
  Object.values(group.sections || {}).flatMap((s) => s.rows || []);

const sumBy = (rows, key) =>
  rows.reduce((s, r) => s + Number(r[key] || 0), 0);

const latestTdc = (rows) =>
  rows
    .filter((r) => r.tdc)
    .reduce((max, r) => {
      const d = new Date(r.tdc);
      return !max || d > max ? d : max;
    }, null);
	
	const calcAskingRate = (balance, tdc) => {
	  if (balance <= 0 || !tdc) return 0;

	  const utcDay = (d) =>
	    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
	  const days = Math.round((utcDay(tdc) - utcDay(new Date())) / 86400000);

	  return days > 0 ? balance / days : balance;
	};

	const getTotals = (rows) => {
	  const scope = sumBy(rows, "scope");
	  const actualTD = sumBy(rows, "actual_till_date");
	  const balance = scope - actualTD;
	  const tdc = latestTdc(rows);

	  return {
	    scope,
	    actualTD,
	    balance,
	    askingRate: calcAskingRate(balance, tdc),
	    actualDay: sumBy(rows, "actual_for_day"),
	    tdc,
	    unit: rows[0]?.unit || "",
	  };
	};

const Dash = () => <span style={{ color: T.gray400 }}>—</span>;

const Pill = ({ bg, color, children, size = "sm" }) => (
  <span
    style={{
      display: "inline-block",
      background: bg,
      color,
      fontSize: size === "sm" ? 11 : 12,
      padding: size === "sm" ? "3px 10px" : "4px 12px",
      borderRadius: 20,
      fontWeight: 700,
      whiteSpace: "nowrap",
      letterSpacing: "0.02em",
    }}
  >
    {children}
  </span>
);

const Badge = ({ count }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      background: T.blue50,
      color: T.blue600,
      fontSize: 12,
      padding: "5px 12px",
      borderRadius: 20,
      fontWeight: 700,
      border: `1px solid ${T.blue100}`,
    }}
  >
    <span
      style={{
        width: 16,
        height: 16,
        borderRadius: "50%",
        background: T.blue600,
        color: "#fff",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 10,
        fontWeight: 700,
      }}
    >
      {count}
    </span>
    {count === 1 ? "Structure" : "Structures"}
  </span>
);

const NUMBER_KEYS = new Set([
  "scope",
  "planned_till_date",
  "actual_till_date",
  "asking_rate_per_day",
  "actual_for_day",
]);

// "Actual Till Date" is now cumulative up to the end of the selected period,
// so the separate "Cum. Actual" column (identical value) was removed.
const INNER_COLS = [
  { key: "structure", label: "Structure", align: "left" },
  { key: "unit", label: "Unit", align: "center" },
  { key: "scope", label: "Scope", align: "right" },
  { key: "planned_till_date", label: "Planned Till Date", align: "right" },
  { key: "actual_till_date", label: "Actual Till Date", align: "right" },
  { key: "asking_rate_per_day", label: "Asking Rate / Day", align: "right" },
  { key: "actual_for_day", label: "Actual For Day", periodLabel: "Actual In Period", align: "right" },
  { key: "mp_deployment", label: "M&P", align: "left" },
  { key: "manpower_deployment", label: "Manpower", align: "left" },
  { key: "tdc", label: "TDC", align: "center" },
];

const OUTER_COL_COUNT = 11;

const outerTh = (align = "left", extra = {}) => ({
  padding: "14px 16px",
  fontSize: 11,
  fontWeight: 700,
  color: "#fff",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  background: "#0F5AA6",
  textAlign: align,
  borderRight: "1px solid rgba(255,255,255,0.12)",
  whiteSpace: "nowrap",
  ...extra,
});

const innerTh = (align = "left") => ({
  padding: "10px 14px",
  fontSize: 11,
  fontWeight: 700,
  color: T.blue700,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  background: "#EBF4FF",
  textAlign: align,
  borderBottom: `2px solid ${T.blue100}`,
  borderRight: `1px solid ${T.blue100}`,
  whiteSpace: "nowrap",
});

const innerTd = (align = "left", extra = {}) => ({
  padding: "11px 14px",
  fontSize: 13,
  textAlign: align,
  borderBottom: `1px solid ${T.border}`,
  borderRight: `1px solid ${T.border}`,
  color: T.gray800,
  whiteSpace: "nowrap",
  ...extra,
});

const getProjectIdFromUrl = () => {
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const last = pathParts[pathParts.length - 1];
  return last && last !== "execution-overview" ? last : null;
};

export default function DailyProgressByProjectLevel() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();

  const [selectedSection, setSelectedSection] = useState("");
  const [selectedActivity, setSelectedActivity] = useState("");

  const [expandedActivities, setExpandedActivities] = useState({});
  const [expandedSections, setExpandedSections] = useState({});

  // Date range (defaults to today → today)
  const [fromDate, setFromDate] = useState(todayLocal());
  const [toDate, setToDate] = useState(todayLocal());

  const isSingleDay = fromDate === toDate;
  const dateLabel = isSingleDay
    ? fmtDate(fromDate)
    : `${fmtDate(fromDate)} to ${fmtDate(toDate)}`;
  const fileTag = isSingleDay ? fromDate : `${fromDate}_to_${toDate}`;
  const periodLabel = isSingleDay ? "Progress on Date" : "Progress in Period";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const projectName = sessionStorage.getItem("projectName");
    const id = getProjectIdFromUrl() || sessionStorage.getItem("projectId");

    saveRouteTitle(
      location.pathname,
      id ? `Daily Progress Report - ${projectName}` : "Daily Progress Report"
    );
  }, [location.pathname, saveRouteTitle]);

  // ─── Fetch (ignores stale responses when dates change quickly) ────────────
  useEffect(() => {
    const projectId =
      getProjectIdFromUrl() || sessionStorage.getItem("projectId");

    if (!fromDate || !toDate || fromDate > toDate) return;

    if (!projectId) {
      console.error("projectId not found in URL or sessionStorage");
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setData([]);

        const response = await axios.get(
          `${API_BASE_URL}/execution/daily-progress`,
          {
            params: {
              fromDate,
              toDate,
              date: toDate, // kept for backward compatibility with the old API
              projectId,
            },
          }
        );

        if (!cancelled) setData(response.data || []);
      } catch (err) {
        console.error("Error fetching data:", err);
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate, location.pathname]);

  // ─── Grouped Rows ─────────────────────────────────────────────────────────
  const buildGroupedRows = (sourceData) => {
    const grouped = {};

    sourceData.forEach((item) => {
      const activity = item.activity_display || item.structure_type || "Unknown";
      const section = item.section || "Unknown";

      if (!grouped[activity]) {
        grouped[activity] = { activity, sections: {} };
      }
      if (!grouped[activity].sections[section]) {
        grouped[activity].sections[section] = { section, rows: [] };
      }
      grouped[activity].sections[section].rows.push(item);
    });

    return Object.values(grouped);
  };

  const uniqueSections = [
    ...new Set(data.map((item) => item.section).filter(Boolean)),
  ];

  const uniqueActivities = [
    ...new Set(
      data
        .filter((item) => !selectedSection || item.section === selectedSection)
        .map((item) => item.activity_display || item.structure_type)
        .filter(Boolean)
    ),
  ];

  const toggleActivity = (activity) =>
    setExpandedActivities((prev) => ({ ...prev, [activity]: !prev[activity] }));

  const toggleSection = (key) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const filteredData = data.filter((item) => {
    const activity = item.activity_display || item.structure_type;
    const sectionMatch = !selectedSection || item.section === selectedSection;
    const activityMatch = !selectedActivity || activity === selectedActivity;
    return sectionMatch && activityMatch;
  });

  const groupedRows = filteredData.length ? buildGroupedRows(filteredData) : [];

  const totalStructures = groupedRows.reduce(
    (sum, g) => sum + getAllRows(g).length,
    0
  );

  // ─── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    if (!groupedRows.length) return alert("No data to export");

    const wb = XLSX.utils.book_new();
    const wsData = [[`Daily Progress Report - ${dateLabel}`]];
    if (selectedSection) wsData.push([`Section : ${selectedSection}`]);
    if (selectedActivity) wsData.push([`Activity : ${selectedActivity}`]);
    wsData.push([]);

    groupedRows.forEach((group) => {
      const allRows = getAllRows(group);
      const t = getTotals(allRows);

      wsData.push([
        "Activity", "Sections", "Unit", "Structures", "Scope (Cum)",
        "Completed Qty (Cum)", "Balance (Cum)", "Asking Rate",
        periodLabel, "TDC",
      ]);
      wsData.push([
        group.activity,
        Object.keys(group.sections || {}).join(", "),
        t.unit,
        allRows.length,
        fmt(t.scope),
        fmt(t.actualTD),
        fmt(t.balance),
        fmt(t.askingRate),
        fmt(t.actualDay),
        t.tdc ? fmtDate(t.tdc) : "",
      ]);
      wsData.push([]);

      wsData.push([
        "Section", "Structure", "Unit", "Scope", "Planned Till Date",
        "Actual Till Date", "Asking Rate / Day",
        isSingleDay ? "Actual For Day" : "Actual In Period",
        "M&P", "Manpower", "TDC",
      ]);

      Object.values(group.sections || {}).forEach((sec) => {
        (sec.rows || []).forEach((row) => {
          wsData.push([
            sec.section,
            row.structure || "",
            row.unit || "",
            fmt(row.scope),
            fmt(row.planned_till_date),
            fmt(row.actual_till_date),
            fmt(row.asking_rate_per_day),
            fmt(row.actual_for_day),
            row.mp_deployment || "",
            row.manpower_deployment || "",
            fmtDate(row.tdc),
          ]);
        });
      });

      wsData.push([], []);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws["!cols"] = Array(12).fill({ wch: 18 });
    XLSX.utils.book_append_sheet(wb, ws, "Daily Progress");
    XLSX.writeFile(wb, `Daily_Progress_${fileTag}.xlsx`);
  };

  // ─── Export PDF ───────────────────────────────────────────────────────────
  // Only structures where work happened in the selected date/period
  // (actual_for_day > 0) are exported; activities with no such structures are skipped.
  const hasWorkDone = (row) => Number(row.actual_for_day || 0) > 0;

  const buildWorkedGroups = () =>
    groupedRows
      .map((group) => {
        const sections = {};
        Object.values(group.sections || {}).forEach((sec) => {
          const workedRows = (sec.rows || []).filter(hasWorkDone);
          if (workedRows.length) {
            sections[sec.section] = { section: sec.section, rows: workedRows };
          }
        });
        return { activity: group.activity, sections };
      })
      .filter((group) => Object.keys(group.sections).length > 0);

  const exportPDF = () => {
    const workedGroups = buildWorkedGroups();
    if (!workedGroups.length) {
      return alert("No work was done in the selected period, nothing to export");
    }

    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

    doc.setFontSize(11);
    doc.text(`Daily Progress Report - ${dateLabel}`, 10, 10);

    let startY = 15;
    doc.setFontSize(9);
    if (selectedSection) {
      doc.text(`Section : ${selectedSection}`, 10, startY);
      startY += 5;
    }
    if (selectedActivity) {
      doc.text(`Activity : ${selectedActivity}`, 10, startY);
      startY += 5;
    }

    const headStyles = { fillColor: [15, 90, 166], textColor: 255, fontSize: 7 };

    workedGroups.forEach((group) => {
      const allRows = getAllRows(group);
      const t = getTotals(getAllRows(groupedRows.find((g) => g.activity === group.activity)));

      autoTable(doc, {
        startY,
        theme: "grid",
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles,
        head: [[
          "Activity", "Sections", "Unit", "Str", "Scope", "Completed",
          "Balance", "Asking Rate", periodLabel, "TDC",
        ]],
        body: [[
          group.activity,
          Object.keys(group.sections).join(", "),
          t.unit,
          allRows.length,
          fmt(t.scope),
          fmt(t.actualTD),
          fmt(t.balance),
          fmt(t.askingRate),
          fmt(t.actualDay),
          t.tdc ? fmtDate(t.tdc) : "",
        ]],
      });

      startY = doc.lastAutoTable.finalY + 3;

      autoTable(doc, {
        startY,
        theme: "grid",
        styles: { fontSize: 6.5, cellPadding: 1 },
        headStyles,
        head: [[
          "Section", "Structure", "Unit", "Scope", "Planned", "Actual",
          "Rate", isSingleDay ? "Day" : "Period", "M&P", "Manpower", "TDC",
        ]],
        body: Object.values(group.sections).flatMap((sec) =>
          sec.rows.map((row) => [
            sec.section,
            row.structure || "",
            row.unit || "",
            fmt(row.scope),
            fmt(row.planned_till_date),
            fmt(row.actual_till_date),
            fmt(row.asking_rate_per_day),
            fmt(row.actual_for_day),
            row.mp_deployment || "",
            row.manpower_deployment || "",
            fmtDate(row.tdc),
          ])
        ),
      });

      startY = doc.lastAutoTable.finalY + 8;
    });

    doc.save(`Daily_Progress_${fileTag}.pdf`);
  };

  // ─── Render Inner Cell ────────────────────────────────────────────────────
  const renderInnerCell = (col, row) => {
    const val = row[col.key];

    if (col.key === "tdc") return fmtDate(val);

    if (col.key === "unit") {
      return <Pill bg={T.blue50} color={T.blue600}>{val || "—"}</Pill>;
    }

    if (col.key === "actual_till_date") {
      const f = fmt(val);
      return f ? <Pill bg={T.green50} color={T.green800}>{f}</Pill> : <Dash />;
    }

    if (col.key === "actual_for_day") {
      const f = fmt(val);
      return f ? <Pill bg={T.purple50} color={T.purple800}>{f}</Pill> : <Dash />;
    }

    if (NUMBER_KEYS.has(col.key)) {
      return fmt(val) || <Dash />;
    }

    return val || "—";
  };

  const selectStyle = {
    border: `1px solid ${T.border}`,
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: 13,
    background: "#fff",
  };

  return (
    <Dashboard>
      <div style={{ padding: "20px 24px", minHeight: "100vh", background: "#F0F2F5" }}>
        {/* Header */}
        <div
          style={{
            background: "#fff",
            border: `1px solid ${T.border}`,
            borderRadius: "16px",
            padding: "20px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
            boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: T.gray800, margin: 0 }}>
              Progress Report
            </h2>
            <div style={{ marginTop: 4, fontSize: 13, color: T.gray600 }}>
              {isSingleDay ? "Report date" : "Report period"}:&nbsp;
              <strong style={{ color: T.blue600 }}>{dateLabel}</strong>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <select
              value={selectedSection}
              onChange={(e) => {
                setSelectedSection(e.target.value);
                setSelectedActivity("");
              }}
              style={selectStyle}
            >
              <option value="">All Sections</option>
              {uniqueSections.map((section) => (
                <option key={section} value={section}>{section}</option>
              ))}
            </select>

            <select
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value)}
              style={selectStyle}
            >
              <option value="">All Activities</option>
              {uniqueActivities.map((activity) => (
                <option key={activity} value={activity}>{activity}</option>
              ))}
            </select>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: T.gray600, fontWeight: 600 }}>From</span>
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(e) => setFromDate(e.target.value)}
                style={{ ...selectStyle, color: T.gray800, outline: "none" }}
              />
              <span style={{ fontSize: 12, color: T.gray600, fontWeight: 600 }}>To</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                max={todayLocal()}
                onChange={(e) => setToDate(e.target.value)}
                style={{ ...selectStyle, color: T.gray800, outline: "none" }}
              />
            </div>

            <button
              onClick={exportExcel}
              style={{
                fontSize: 12,
                padding: "9px 18px",
                borderRadius: "8px",
                background: "#4D7C0F",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ↓ Export Excel
            </button>

            <button
              onClick={exportPDF}
              style={{
                fontSize: 12,
                padding: "9px 18px",
                borderRadius: "8px",
                background: "#B91C1C",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ↓ Export PDF
            </button>
          </div>
        </div>

        {/* Main Table */}
        <div
          style={{
            background: "#fff",
            border: `1px solid ${T.border}`,
            borderRadius: "16px",
            overflow: "hidden",
            boxShadow: "0 4px 14px rgba(15,23,42,0.08)",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={outerTh("center", { width: 50 })}></th>
                  <th style={outerTh()}>Activity</th>
                  <th style={outerTh("center")}>Unit</th>
                  <th style={outerTh("center")}>Structures</th>
                  <th style={outerTh("right")}>Scope (Cum)</th>
                  <th style={outerTh("right")}>Completed Qty (Cum)</th>
                  <th style={outerTh("right")}>Balance (Cum)</th>
                  <th style={outerTh("right")}>Asking Rate</th>
                  <th style={outerTh("right")}>{periodLabel}</th>
                  <th style={outerTh("center")}>TDC</th>
                  <th style={outerTh("center")}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={OUTER_COL_COUNT} style={{ padding: 40, textAlign: "center", color: T.gray600 }}>
                      Loading...
                    </td>
                  </tr>
                ) : groupedRows.length === 0 ? (
                  <tr>
                    <td colSpan={OUTER_COL_COUNT} style={{ padding: 40, textAlign: "center", color: T.gray600 }}>
                      No data available
                    </td>
                  </tr>
                ) : (
                  groupedRows.map((activityGroup) => {
                    const activityExpanded = expandedActivities[activityGroup.activity];
                    const allRows = getAllRows(activityGroup);
                    const at = getTotals(allRows);

                    return (
                      <React.Fragment key={activityGroup.activity}>
                        {/* LEVEL 1 ACTIVITY */}
                        <tr
                          onClick={() => toggleActivity(activityGroup.activity)}
                          style={{
                            background: "linear-gradient(90deg,#E8F2FF,#D7E9FF)",
                            cursor: "pointer",
                            borderTop: "2px solid #0F5AA6",
                            borderBottom: "1px solid #BFD8F6",
                            height: "58px",
                            boxShadow: "0 2px 6px rgba(15,90,166,.08)",
                          }}
                        >
                          <td style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#0F3F78" }}>
                            {activityExpanded ? "▼" : "▶"}
                          </td>
                          <td>{activityGroup.activity}</td>
                          <td>{at.unit}</td>
                          <td><Badge count={allRows.length} /></td>
                          <td style={{ textAlign: "right" }}>{fmt(at.scope)}</td>
                          <td style={{ textAlign: "center" }}>
                            <Pill bg={T.green50} color={T.green800}>{fmt(at.actualTD)}</Pill>
                          </td>
                          <td style={{ textAlign: "right" }}>{fmt(at.balance)}</td>
                          <td style={{ textAlign: "right" }}>{fmt(at.askingRate)}</td>
                          <td style={{ textAlign: "center" }}>
                            <Pill bg={T.purple50} color={T.purple800}>{fmt(at.actualDay)}</Pill>
                          </td>
                          <td style={{ textAlign: "center" }}>{at.tdc ? fmtDate(at.tdc) : "—"}</td>
                          <td></td>
                        </tr>

                        {/* LEVEL 2 SECTION */}
                        {activityExpanded &&
                          Object.values(activityGroup.sections).map((sectionGroup) => {
                            const sectionKey = `${activityGroup.activity}_${sectionGroup.section}`;
                            const sectionExpanded = expandedSections[sectionKey];
                            const rows = sectionGroup.rows || [];
                            const st = getTotals(rows);

                            return (
                              <React.Fragment key={sectionKey}>
                                <tr
                                  onClick={() => toggleSection(sectionKey)}
                                  style={{
                                    background: "#F8FBFF",
                                    borderLeft: "6px solid #4F8DD8",
                                    borderBottom: "1px solid #E5EEF9",
                                    cursor: "pointer",
                                  }}
                                >
                                  <td style={{ textAlign: "center", color: "#4F8DD8", fontWeight: 700, fontSize: 16, width: "50px" }}>
                                    {sectionExpanded ? "▼" : "▶"}
                                  </td>
                                  <td style={{ padding: "14px 16px", fontWeight: 700, color: "#334155" }}>
                                    {sectionGroup.section}
                                  </td>
                                  <td>{st.unit}</td>
                                  <td><Badge count={rows.length} /></td>
                                  <td style={{ textAlign: "right" }}>{fmt(st.scope)}</td>
                                  <td style={{ textAlign: "center" }}>
                                    <Pill bg={T.green50} color={T.green800}>{fmt(st.actualTD)}</Pill>
                                  </td>
                                  <td style={{ textAlign: "right" }}>{fmt(st.balance)}</td>
                                  <td style={{ textAlign: "right" }}>{fmt(st.askingRate)}</td>
                                  <td style={{ textAlign: "center" }}>
                                    <Pill bg={T.purple50} color={T.purple800}>{fmt(st.actualDay)}</Pill>
                                  </td>
                                  <td style={{ textAlign: "center" }}>{fmtDate(st.tdc)}</td>
                                  <td style={{ textAlign: "center" }}>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSection(sectionKey);
                                      }}
                                      style={{
                                        padding: "6px 18px",
                                        borderRadius: "20px",
                                        border: "1px solid #CBD5E1",
                                        background: "#fff",
                                        cursor: "pointer",
                                      }}
                                    >
                                      {sectionExpanded ? "Hide" : "View"}
                                    </button>
                                  </td>
                                </tr>

                                {/* LEVEL 3 STRUCTURES */}
                                {sectionExpanded && (
                                  <tr>
                                    <td colSpan={OUTER_COL_COUNT} style={{ background: "#F4F9FF", padding: "18px 20px 20px 70px" }}>
                                      <div
                                        style={{
                                          border: "1px solid #D4E6FB",
                                          borderRadius: "18px",
                                          background: "#FFF",
                                          overflow: "auto",
                                          boxShadow: "0 10px 25px rgba(15,90,166,.10)",
                                        }}
                                      >
                                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                          <thead>
                                            <tr>
                                              {INNER_COLS.map((col) => (
                                                <th key={col.key} style={innerTh(col.align)}>
                                                  {!isSingleDay && col.periodLabel ? col.periodLabel : col.label}
                                                </th>
                                              ))}
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {rows.map((row, ri) => (
                                              <tr key={ri} style={{ background: ri % 2 === 0 ? "#FFFFFF" : "#F8FBFF" }}>
                                                {INNER_COLS.map((col) => (
                                                  <td key={col.key} style={innerTd(col.align)}>
                                                    {renderInnerCell(col, row)}
                                                  </td>
                                                ))}
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div
            style={{
              padding: "12px 20px",
              background: "#F8FAFC",
              borderTop: `1px solid ${T.border}`,
              fontSize: 12,
              color: T.gray600,
            }}
          >
            Showing <strong>{groupedRows.length}</strong> activities ·{" "}
            <strong>{totalStructures}</strong> structures
          </div>
        </div>
      </div>
    </Dashboard>
  );
}