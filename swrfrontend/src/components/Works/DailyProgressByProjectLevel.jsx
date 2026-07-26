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
  if (val === null || val === undefined || val === "") {
    return null;
  }

  const n = Number(val);

  if (isNaN(n)) {
    return null;
  }

  return n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const fmtPercent = (val) => {
  if (val === null || val === undefined || val === "") return null;

  const n = parseFloat(val);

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

const Dash = () => (
  <span style={{ color: T.gray400 }}>
    —
  </span>
);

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
  "cumulative_actual",
]);

const INNER_COLS = [
  { key: "structure", label: "Structure", align: "left" },
  { key: "unit", label: "Unit", align: "center" },
  { key: "scope", label: "Scope", align: "right" },
  { key: "planned_till_date", label: "Planned Till Date", align: "right" },
  { key: "actual_till_date", label: "Actual Till Date", align: "right" },
  { key: "asking_rate_per_day", label: "Asking Rate / Day", align: "right" },
  { key: "actual_for_day", label: "Actual For Day", align: "right" },
  { key: "cumulative_actual", label: "Cum. Actual", align: "right" },
  { key: "mp_deployment", label: "M&P", align: "center" },
  { key: "manpower_deployment", label: "Manpower", align: "center" },  
  { key: "tdc", label: "TDC", align: "center" },
];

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

export default function DailyProgressByProjectLevel() {
  const { saveRouteTitle } = usePageTitle();

  const location = useLocation();
  
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedActivity, setSelectedActivity] = useState("");

  const [expandedActivities, setExpandedActivities] = useState({});
  const [expandedSections, setExpandedSections] = useState({});

  const [expandedRows, setExpandedRows] = useState({});

  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [data, setData] = useState([]);

  const [loading, setLoading] = useState(false);

  const [projectId, setProjectId] = useState("");

  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);

    const last = segments[segments.length - 1];

    const projectName = sessionStorage.getItem("projectName");

    const id =
      last && last !== "execution-overview"
        ? last
        : sessionStorage.getItem("projectId");

    saveRouteTitle(
      location.pathname,
      id
        ? `Daily Progress Report - ${projectName}`
        : "Daily Progress Report"
    );
  }, [location.pathname, saveRouteTitle]);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchData = async (
    date,
    currentProjectId
  ) => {
    try {
      console.log("fetchData running...");
      console.log("Date =>", date);
      console.log(
        "Project ID =>",
        currentProjectId
      );

      setLoading(true);

      setData([]);

      const response = await axios.get(
        `${API_BASE_URL}/execution/daily-progress`,
        {
          params: {
            date: date,
            projectId: getProjectIdFromUrl(),
          },
        }
      );

      console.log(
        "API RESPONSE =>",
        response.data
      );

      setData(response.data || []);
    } catch (err) {
      console.error(
        "Error fetching data:",
        err
      );

      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedProjectId =
      sessionStorage.getItem("projectId");

    console.log(
      "Stored Project ID =>",
      storedProjectId
    );

    console.log(
      "Selected Date Changed =>",
      selectedDate
    );

    if (storedProjectId) {
      setProjectId(storedProjectId);

      console.log(
        "Calling API with =>",
        selectedDate,
        storedProjectId
      );

      fetchData(selectedDate, storedProjectId);
    } else {
      console.error(
        "projectId not found in sessionStorage"
      );
    }
  }, [selectedDate]);

  // ─── Grouped Rows ─────────────────────────────────────────────────────────
  const buildGroupedRows = (sourceData) => {
    const grouped = {};

    sourceData.forEach((item) => {
      const activity =
        item.activity_display ||
        item.structure_type ||
        "Unknown";

      const section =
        item.section || "Unknown";

      if (!grouped[activity]) {
        grouped[activity] = {
          activity,
          sections: {},
        };
      }

      if (!grouped[activity].sections[section]) {
        grouped[activity].sections[section] = {
          section,
          rows: [],
        };
      }

      grouped[activity].sections[section].rows.push(item);
    });

    return Object.values(grouped);
    };
  
  const uniqueSections = [
    ...new Set(data.map((item) => item.section).filter(Boolean)),
  ];

  const toggleActivity = (activity) => {
  setExpandedActivities(prev => ({
    ...prev,
    [activity]: !prev[activity]
  }));
};

const toggleSection = (key) => {
  setExpandedSections(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
};

  const uniqueActivities = [
    ...new Set(
      data
        .filter(
          (item) =>
            !selectedSection ||
            item.section === selectedSection
        )
        .map(
          (item) =>
            item.activity_display ||
            item.structure_type
        )
        .filter(Boolean)
    ),
  ];
  
  const getProjectIdFromUrl = () => {
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    return pathParts[pathParts.length - 1]; // "P02"
  };

  
  
  const filteredData = data.filter((item) => {
    const activity =
      item.activity_display ||
      item.structure_type;

    const sectionMatch =
      !selectedSection ||
      item.section === selectedSection;

    const activityMatch =
      !selectedActivity ||
      activity === selectedActivity;

    return sectionMatch && activityMatch;
  });

  const groupedRows = filteredData.length
    ? buildGroupedRows(filteredData)
    : [];

  const toggleRow = (key) => {
    setExpandedRows((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

const totalStructures = groupedRows.reduce((sum, activity) => {
  return (
    sum +
    Object.values(activity.sections || {}).reduce(
      (sectionSum, section) =>
        sectionSum + (section.rows?.length || 0),
      0
    )
  );
}, 0);

  // ─── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const wsData = [];

    groupedRows.forEach((group) => {
      const summaryRow = group.rows[0] || {};

      // ─── Summary Header
	  wsData.push([
	    "Section",
	    "Activity",
	    "Structures",
	    "Total Scope",
	    "Actual Till Date",
	    "Asking Rate / Day",
	    "Actual For Day",
	    "Deployment M&P",          
	    "Deployment Manpower",    
	    "Daily Progress %",
	  ]);

      // ─── Summary Data
	  wsData.push([
	    Object.keys(group.sections || {}).join(", "),
      group.activity,
      `${Object.values(group.sections || {})
        .reduce((s, sec) => s + (sec.rows?.length || 0), 0)
      } Structures`,
	    fmt(summaryRow.sum_scope ?? summaryRow.scope),
	    fmt(summaryRow.sum_actual_till_date ?? summaryRow.actual_till_date),
	    fmt(summaryRow.asking_rate_per_day),
	    fmt(summaryRow.sum_actual_for_day ?? summaryRow.actual_for_day),

	    summaryRow.mp_deployment || "",         
	    summaryRow.manpower_deployment || "",    

	    fmtPercent(
	      summaryRow.sum_daily_progress_percent ??
	      summaryRow.daily_progress_percent
	    )
	      ? `${fmtPercent(
	          summaryRow.sum_daily_progress_percent ??
	          summaryRow.daily_progress_percent
	        )} %`
	      : "",
	  ]);

      wsData.push([]);

      // ─── Detail Header
	  wsData.push([
	    "Structure",
	    "Unit",
	    "Scope",
	    "Planned Till Date",
	    "Actual Till Date",
	    "Asking Rate / Day",
	    "Actual For Day",
	    "Cum. Actual",
	    "M&P",
	    "Manpower",
	    "TDC",
	  ]);

      // ─── Detail Rows
      group.rows.forEach((row) => {
		wsData.push([
		  row.structure || "",
		  row.unit || "",
		  fmt(row.scope),
		  fmt(row.planned_till_date),
		  fmt(row.actual_till_date),
		  fmt(row.asking_rate_per_day),
		  fmt(row.actual_for_day),
		  fmt(row.cumulative_actual),
		  row.mp_deployment || "",
		  row.manpower_deployment || "",
		  fmtDate(row.tdc),
		]);
      });

      wsData.push([]);
      wsData.push([]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, "Daily Progress");

    XLSX.writeFile(wb, `Daily_Progress_${selectedDate}.xlsx`);
  };
  
  
  const exportPDF = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(10);

	doc.text(
	  `Daily Progress Report - ${selectedDate}`,
	  10,
	  10
	);

	let startY = 15;

	if (selectedSection) {
	  doc.text(`Section : ${selectedSection}`, 10, startY);
	  startY += 5;
	}

	if (selectedActivity) {
	  doc.text(`Activity : ${selectedActivity}`, 10, startY);
	  startY += 5;
	}

    groupedRows.forEach((group) => {
      const summaryRow = group.rows[0] || {};

      // ───── SUMMARY TABLE ─────
      autoTable(doc, {
        startY,
        theme: "grid",

        styles: {
          fontSize: 6,
          cellPadding: 1.5,
          overflow: "linebreak",
        },

        headStyles: {
          fillColor: [15, 90, 166],
          textColor: 255,
          fontSize: 6,
        },

        columnStyles: {
          0: { cellWidth: 20 }, // Section
          1: { cellWidth: 22 }, // Activity
          2: { cellWidth: 14 }, // Structures
          3: { cellWidth: 18 }, // Scope
          4: { cellWidth: 18 }, // Actual TD
          5: { cellWidth: 16 }, // Asking Rate
          6: { cellWidth: 16 }, // Actual Day
          7: { cellWidth: 14 }, // M&P
          8: { cellWidth: 18 }, // Manpower
          9: { cellWidth: 16 }, // Progress
        },

        head: [[
          "Section",
          "Activity",
          "Str",
          "Scope",
          "Actual TD",
          "Rate",
          "Day",
          "M&P",
          "Manpower",
          "%"
        ]],

        body: [[
          Object.keys(group.sections || {}).join(", "),
          group.activity,
          `${Object.values(group.sections || {})
            .reduce((s, sec) => s + (sec.rows?.length || 0), 0)
          }`,
          fmt(summaryRow.sum_scope ?? summaryRow.scope),
          fmt(summaryRow.sum_actual_till_date ?? summaryRow.actual_till_date),
          fmt(summaryRow.asking_rate_per_day),
          fmt(summaryRow.sum_actual_for_day ?? summaryRow.actual_for_day),
          summaryRow.mp_deployment || "",
          summaryRow.manpower_deployment || "",
          fmtPercent(
            summaryRow.sum_daily_progress_percent ??
            summaryRow.daily_progress_percent
          )
            ? fmtPercent(
                summaryRow.sum_daily_progress_percent ??
                summaryRow.daily_progress_percent
              ) + " %"
            : ""
        ]],
      });

      startY = (doc.lastAutoTable?.finalY || startY) + 4;

      // ───── DETAIL TABLE ─────
      autoTable(doc, {
        startY,
        theme: "grid",

        styles: {
          fontSize: 5.5,
          cellPadding: 1,
          overflow: "linebreak",
        },

        headStyles: {
          fillColor: [15, 90, 166],
          textColor: 255,
          fontSize: 5.5,
        },

        columnStyles: {
          0: { cellWidth: 18 }, // Structure
          1: { cellWidth: 12 }, // Unit
          2: { cellWidth: 14 }, // Scope
          3: { cellWidth: 16 }, // Planned
          4: { cellWidth: 16 }, // Actual
          5: { cellWidth: 14 }, // Rate
          6: { cellWidth: 12 }, // Day
          7: { cellWidth: 14 }, // M&P
          8: { cellWidth: 18 }, // Manpower
          9: { cellWidth: 14 }, // Cum
          10: { cellWidth: 14 }, // TDC
        },

        head: [[
          "Structure",
          "Unit",
          "Scope",
          "Planned",
          "Actual",
          "Rate",
          "Day",
          "M&P",
          "Manpower",
          "Cum",
          "TDC"
        ]],

        body: group.rows.map((row) => ([
          row.structure || "",
          row.unit || "",
          fmt(row.scope),
          fmt(row.planned_till_date),
          fmt(row.actual_till_date),
          fmt(row.asking_rate_per_day),
          fmt(row.actual_for_day),
          row.mp_deployment || "",
          row.manpower_deployment || "",
          fmt(row.cumulative_actual),
          fmtDate(row.tdc),
        ])),
      });

      startY = (doc.lastAutoTable?.finalY || startY) + 6;
    });

    doc.save(`Daily_Progress_${selectedDate}.pdf`);
  };
  
  
  
  
  
  
  // ─── Render Inner Cell ────────────────────────────────────────────────────
  const renderInnerCell = (col, row) => {
    const val = row[col.key];

    if (col.key === "tdc") {
      return fmtDate(val);
    }

    if (col.key === "unit") {
      return (
        <Pill bg={T.blue50} color={T.blue600}>
          {val || "—"}
        </Pill>
      );
    }

    if (col.key === "actual_till_date") {
      const f = fmt(val);

      return f
        ? <Pill bg={T.green50} color={T.green800}>{f}</Pill>
        : <Dash />;
    }

    if (col.key === "actual_for_day") {
      const f = fmt(val);

      return f
        ? <Pill bg={T.purple50} color={T.purple800}>{f}</Pill>
        : <Dash />;
    }

    if (NUMBER_KEYS.has(col.key)) {
      const f = fmt(val);

      return f || <Dash />;
    }

    return val || "—";
  };



  return (
    <Dashboard>
      <div
        style={{
          padding: "20px 24px",
          minHeight: "100vh",
          background: "#F0F2F5",
        }}
      >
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
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: T.gray800,
                margin: 0,
              }}
            >
              Daily Progress Report
            </h2>

            <div
              style={{
                marginTop: 4,
                fontSize: 13,
                color: T.gray600,
              }}
            >
              Report date:&nbsp;
              <strong style={{ color: T.blue600 }}>
                {new Date(selectedDate).toLocaleDateString("en-GB")}
              </strong>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
		  
		  <select
		    value={selectedSection}
		    onChange={(e) => {
		      setSelectedSection(e.target.value);
		      setSelectedActivity("");
		    }}
		    style={{
		      border: `1px solid ${T.border}`,
		      borderRadius: "8px",
		      padding: "8px 12px",
		      fontSize: 13,
		      background: "#fff",
		    }}
		  >
		    <option value="">All Sections</option>

		    {uniqueSections.map((section) => (
		      <option key={section} value={section}>
		        {section}
		      </option>
		    ))}
		  </select>

		  <select
		    value={selectedActivity}
		    onChange={(e) =>
		      setSelectedActivity(e.target.value)
		    }
		    style={{
		      border: `1px solid ${T.border}`,
		      borderRadius: "8px",
		      padding: "8px 12px",
		      fontSize: 13,
		      background: "#fff",
		    }}
		  >
		    <option value="">All Activities</option>

		    {uniqueActivities.map((activity) => (
		      <option key={activity} value={activity}>
		        {activity}
		      </option>
		    ))}
		  </select>	  
		  
            <input
              type="date"
              value={selectedDate}
			  onChange={(e) => {
			    console.log(
			      "Date Changed =>",
			      e.target.value
			    );

			    setSelectedDate(e.target.value);
			  }}
              style={{
                border: `1px solid ${T.border}`,
                borderRadius: "8px",
                padding: "8px 12px",
                fontSize: 13,
                background: "#fff",
                color: T.gray800,
                outline: "none",
              }}
            />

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
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
              }}
            >
              <thead>
                <tr>
                  <th style={outerTh("center", { width: 50 })}></th>

                  {/* <th style={outerTh()}>
                    Section
                  </th> */}

                  <th style={outerTh()}>
                    Activity
                  </th>

                  <th style={outerTh("center")}>
                    Unit
                  </th>

                  <th style={outerTh("center")}>
                    Structures
                  </th>

				  <th style={outerTh("right")}>
				    Scope (Cum)
				  </th>

				  <th style={outerTh("right")}>
				    Completed Qty (Cum)
				  </th>

				  <th style={outerTh("right")}>
				    Balance (Cum)
				  </th>

				  <th style={outerTh("right")}>
				    Asking Rate
				  </th>

				  <th style={outerTh("right")}>
				    Progress on Date (Cum)
				  </th>


				  <th style={outerTh("center")}>
				    TDC
				  </th>

                  <th style={outerTh("center")}>
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={12}
                      style={{
                        padding: 40,
                        textAlign: "center",
                        color: T.gray600,
                      }}
                    >
                      Loading...
                    </td>
                  </tr>
                ) : groupedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      style={{
                        padding: 40,
                        textAlign: "center",
                        color: T.gray600,
                      }}
                    >
                      No data available
                    </td>
                  </tr>
                ) : (
                  groupedRows.map((activityGroup, index) => {

  const activityExpanded =
    expandedActivities[activityGroup.activity];

  return (
    <React.Fragment key={activityGroup.activity}>

      {/* LEVEL 1 ACTIVITY */}

      {(() => {

        const allRows = Object.values(
          activityGroup.sections || {}
        ).flatMap(sec => sec.rows || []);

        const totalScope = allRows.reduce(
          (s, r) => s + Number(r.scope || 0),
          0
        );

        const totalActualTillDate = allRows.reduce(
          (s, r) => s + Number(r.actual_till_date || 0),
          0
        );

        const totalActualForDay = allRows.reduce(
          (s, r) => s + Number(r.actual_for_day || 0),
          0
        );

        const totalBalance =
          totalScope - totalActualTillDate;

        const firstRow = allRows[0] || {};

        const totalAskingRate = allRows.reduce(
          (sum, r) => sum + Number(r.asking_rate_per_day || 0),
          0
        );

        const maxTdc = allRows
        .filter(r => r.tdc)
        .reduce((max, r) => {
          const current = new Date(r.tdc);

          return !max || current > max
            ? current
            : max;
        }, null);

        return (

          <tr
            onClick={() =>
              toggleActivity(activityGroup.activity)
            }
            style={{
              background: "linear-gradient(90deg,#E8F2FF,#D7E9FF)",
              cursor: "pointer",
              borderTop: "2px solid #0F5AA6",
              borderBottom: "1px solid #BFD8F6",
              height: "58px",
              boxShadow: "0 2px 6px rgba(15,90,166,.08)"
            }}
          >
            <td
              style={{
                textAlign: "center",
                fontSize: 18,
                fontWeight: 700,
                color: "#0F3F78"
              }}
              >
              {activityExpanded ? "▼" : "▶"}
            </td>

            {/* <td></td> */}

            <td>
              {activityGroup.activity}
            </td>

            <td>
              {firstRow.unit}
            </td>

            <td>
              <Badge count={allRows.length} />
            </td>

            <td style={{ textAlign: "right" }}>
              {fmt(totalScope)}
            </td>

            <td style={{ textAlign: "center" }}>
              <Pill
                bg={T.green50}
                color={T.green800}
              >
                {fmt(totalActualTillDate)}
              </Pill>
            </td>

            <td style={{ textAlign: "right" }}>
              {fmt(totalBalance)}
            </td>

            <td style={{ textAlign: "right" }}>
              {fmt(totalAskingRate)}
            </td>

            <td style={{ textAlign: "center" }}>
              <Pill
                bg={T.purple50}
                color={T.purple800}
              >
                {fmt(totalActualForDay)}
              </Pill>
            </td>

            <td style={{ textAlign: "center" }}>
              {maxTdc
                ? fmtDate(maxTdc)
                : "—"}
            </td>

            <td></td>
          </tr>

        );
      })()}

      {/* LEVEL 2 SECTION */}

      {activityExpanded &&
        Object.values(
          activityGroup.sections
        ).map((sectionGroup) => {

          const sectionKey =
            `${activityGroup.activity}_${sectionGroup.section}`;

          const sectionExpanded =
            expandedSections[sectionKey];

          const rows = sectionGroup.rows || [];

          const summaryRow = rows[0] || {};

          const totalScope = rows.reduce(
            (sum, r) => sum + Number(r.scope || 0),
            0
          );

          const totalActualTillDate = rows.reduce(
            (sum, r) => sum + Number(r.actual_till_date || 0),
            0
          );

          const totalActualForDay = rows.reduce(
            (sum, r) => sum + Number(r.actual_for_day || 0),
            0
          );

          const totalAskingRate = rows.reduce(
            (sum, r) => sum + Number(r.asking_rate_per_day || 0),
            0
          );

          const maxTdc = rows
            .filter(r => r.tdc)
            .reduce((max, r) => {
              const current = new Date(r.tdc);
              return !max || current > max ? current : max;
            }, null);

          const totalBalance =
            totalScope - totalActualTillDate;

          return (
            <React.Fragment key={sectionKey}>

              <tr
                onClick={() =>
                  toggleSection(sectionKey)
                }
                style={{
                  background:"#F8FBFF",
                  borderLeft:"6px solid #4F8DD8",
                  borderBottom:"1px solid #E5EEF9",
                  paddingLeft:"35px",
                  cursor:"pointer",
                }}
              >
                <td
                  style={{
                    textAlign: "center",
                    color: "#4F8DD8",
                    fontWeight: 700,
                    fontSize: 16,
                    position:"relative",
                    width:"50px",
                  }}
                >
                  {sectionExpanded ? "▼" : "▶"}
                </td>

                <td
                  style={{
                    padding: "14px 16px",
                    fontWeight: 700,
                    color: "#334155"
                  }}
                >
                  {sectionGroup.section}
                </td>

                {/* <td>
                  {activityGroup.activity}
                </td> */}

                <td>
                  {summaryRow.unit}
                </td>

                <td>
                  <Badge count={rows.length} />
                </td>

                <td style={{ textAlign: "right" }}>
                  {fmt(totalScope)}
                </td>

                <td style={{ textAlign: "center" }}>
                  <Pill
                    bg={T.green50}
                    color={T.green800}
                  >
                    {fmt(totalActualTillDate)}
                  </Pill>
                </td>

                <td style={{ textAlign: "right" }}>
                  {fmt(totalBalance)}
                </td>

                <td style={{ textAlign: "right" }}>
                  {fmt(totalAskingRate)}
                </td>

                <td style={{ textAlign: "center" }}>
                  <Pill
                    bg={T.purple50}
                    color={T.purple800}
                  >
                    {fmt(totalActualForDay)}
                  </Pill>
                </td>

                <td style={{ textAlign: "center" }}>
                  {fmtDate(maxTdc)}
                </td>

                <td style={{ textAlign: "center" }}>
                  <button
                    style={{
                      padding: "6px 18px",
                      borderRadius: "20px",
                      border: "1px solid #CBD5E1",
                      background: "#fff",
                      cursor: "pointer"
                    }}
                  >
                    {sectionExpanded ? "Hide" : "View"}
                  </button>
                </td>

                
              </tr>

              {/* LEVEL 3 STRUCTURES */}

              {sectionExpanded && (
                <tr>
                  <td
                    colSpan={12}
                    style={{
                      background:"#F4F9FF",
                      padding:"18px 20px 20px 70px",
                    }}
                  >
                    <div
                      style={{
                        border:"1px solid #D4E6FB",
                        borderRadius:"18px",
                        background:"#FFF",
                        overflow:"hidden",
                        boxShadow:
                          "0 10px 25px rgba(15,90,166,.10)"
                      }}
                    >
                      <table
                        style={{
                          width: "100%",
                          borderCollapse:
                            "collapse",
                        }}
                      >
                        <thead>
                          <tr>
                            {INNER_COLS.map(
                              (col) => (
                                <th
                                  key={col.key}
                                  style={innerTh(
                                    col.align
                                  )}
                                >
                                  {col.label}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>

                        <tbody>
                          {sectionGroup.rows.map(
                            (row, ri) => (
                              <tr 
                              key={ri}
                              style={{
                                background:
                                  ri % 2 === 0
                                    ? "#FFFFFF"
                                    : "#F8FBFF"
                              }}
                              >
                                {INNER_COLS.map(
                                  (col) => (
                                    <td
                                      key={col.key}
                                      style={innerTd(
                                        col.align
                                      )}
                                    >
                                      {renderInnerCell(
                                        col,
                                        row
                                      )}
                                    </td>
                                  )
                                )}
                              </tr>
                            )
                          )}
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