import React, { useEffect, useState, useMemo } from "react";

import axios from "axios";

import { useLocation } from "react-router-dom";

import Dashboard from "../Dashboard/Dashboard";

import { API_BASE_URL } from "../../config";

import { usePageTitle } from "../../context/PageTitleContext";

const T = {
  blue600: "#185FA5",
  blue700: "#0F5AA6",
  gray100: "#F1F5F9",
  gray200: "#E2E8F0",
  gray400: "#94A3B8",
  gray600: "#475569",
  gray800: "#1E293B",
};

const IMAGE_BASE =
  "http://20.193.168.130:8444/erpmis/Rfi-Storage/uploads/siteImages/";

const MAX_COMPARE = 2;

export default function SitePhotosByProjectLevel() {

  const location = useLocation();

  const { saveRouteTitle } = usePageTitle();

  const [data, setData] = useState([]);

  const [loading, setLoading] = useState(false);

  const [projectId, setProjectId] = useState("");

  // Gallery
  const [galleryOpen, setGalleryOpen] = useState(false);

  const [galleryImages, setGalleryImages] = useState([]);

  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const [selectedRow, setSelectedRow] = useState(null);

  // ─────────────────────────────────────────────────────────────
  // Compare Photos
  // ─────────────────────────────────────────────────────────────
  const [compareMode, setCompareMode] = useState(false);

  const [selectedForCompare, setSelectedForCompare] = useState([]);

  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const [compareIndices, setCompareIndices] = useState([]);

  const [compareFullScreen, setCompareFullScreen] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // Column Filters
  // ─────────────────────────────────────────────────────────────
  const [filters, setFilters] = useState({
    section: "",
    dateFrom: "",
    dateTo: "",
    structure_type: "",
    structure: "",
    strip_chart_component: "",
    strip_chart_component_id: "",
  });

  // Cascading stage: dateFrom & dateTo belong to the SAME stage
  // (changing one shouldn't clear the other), everything after
  // the date-range stage still gets reset.
  const FILTER_STAGE = {
    section: 0,
    dateFrom: 1,
    dateTo: 1,
    structure_type: 2,
    structure: 3,
    strip_chart_component: 4,
    strip_chart_component_id: 5,
  };

  const handleFilterChange = (column, value) => {
    setFilters((prev) => {

      const updated = { ...prev, [column]: value };

      const currentStage = FILTER_STAGE[column];

      // Reset every filter that belongs to a LATER stage
      Object.keys(FILTER_STAGE).forEach((key) => {
        if (FILTER_STAGE[key] > currentStage) {
          updated[key] = "";
        }
      });

      // When Section changes, pre-fill the date range with the
      // actual min/max dates available for that section's data
      if (column === "section") {

        const afterSection = value
          ? data.filter(
              (row) => String(row.section || "") === value
            )
          : data;

        const availableDates = afterSection
          .map((row) => parseDateOnly(row.created_date))
          .filter(Boolean)
          .sort((a, b) => a - b);

        if (availableDates.length) {
          updated.dateFrom = toISODate(availableDates[0]);
          updated.dateTo = toISODate(
            availableDates[availableDates.length - 1]
          );
        }
      }

      return updated;
    });
  };

  const clearFilters = () => {
    setFilters({
      section: "",
      dateFrom: "",
      dateTo: "",
      structure_type: "",
      structure: "",
      strip_chart_component: "",
      strip_chart_component_id: "",
    });
  };

  const formatDDMMYYYY = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-GB").replace(/\//g, "-");
  };

  // yyyy-mm-dd (for <input type="date"> value/min/max) with time zeroed out
  const toISODate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d)) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const parseDateOnly = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d)) return null;
    d.setHours(0, 0, 0, 0);
    return d;
  };

  // ─────────────────────────────────────────────────────────────
  // Unique Filter Options (CASCADING / dependent on prior selections)
  // Section -> Date Range -> Structure Type -> Structure -> Component -> Component ID
  // ─────────────────────────────────────────────────────────────
  const getUniqueValues = (rows, key, formatter) => {

    const values = rows
      .map((row) => {
        const raw = row[key];
        return formatter ? formatter(raw) : raw;
      })
      .filter((v) => v !== undefined && v !== null && v !== "");

    return Array.from(new Set(values)).sort((a, b) =>
      String(a).localeCompare(String(b))
    );
  };

  const applyDateRange = (rows, fromVal, toVal) => {

    if (!fromVal && !toVal) return rows;

    return rows.filter((row) => {

      const rowDate = parseDateOnly(row.created_date);

      if (!rowDate) return false;

      if (fromVal && rowDate < parseDateOnly(fromVal)) return false;

      if (toVal && rowDate > parseDateOnly(toVal)) return false;

      return true;
    });
  };

  const filterOptions = useMemo(() => {

    // Level 0: full data -> Section options (the starting dropdown)
    const sectionOptions = getUniqueValues(data, "section");

    // Level 1: data narrowed by selected Section -> bounds for Date Range picker
    const afterSection = filters.section
      ? data.filter(
          (row) => String(row.section || "") === filters.section
        )
      : data;

    const availableDates = afterSection
      .map((row) => parseDateOnly(row.created_date))
      .filter(Boolean)
      .sort((a, b) => a - b);

    const minDate = availableDates.length
      ? toISODate(availableDates[0])
      : "";

    // Max selectable is the latest date present in the data
    const maxDate = availableDates.length
      ? toISODate(availableDates[availableDates.length - 1])
      : "";

    // Level 2: narrowed by Section + Date Range -> Structure Type options
    const afterDateRange = applyDateRange(
      afterSection,
      filters.dateFrom,
      filters.dateTo
    );

    const structureTypeOptions = getUniqueValues(
      afterDateRange,
      "structure_type"
    );

    // Level 3: narrowed further -> Structure options
    const afterStructureType = filters.structure_type
      ? afterDateRange.filter(
          (row) =>
            String(row.structure_type || "") ===
            filters.structure_type
        )
      : afterDateRange;

    const structureOptions = getUniqueValues(
      afterStructureType,
      "structure"
    );

    // Level 4: narrowed further -> Structure Component options
    const afterStructure = filters.structure
      ? afterStructureType.filter(
          (row) => String(row.structure || "") === filters.structure
        )
      : afterStructureType;

    const componentOptions = getUniqueValues(
      afterStructure,
      "strip_chart_component"
    );

    // Level 5: narrowed further -> Component ID options
    const afterComponent = filters.strip_chart_component
      ? afterStructure.filter(
          (row) =>
            String(row.strip_chart_component || "") ===
            filters.strip_chart_component
        )
      : afterStructure;

    const componentIdOptions = getUniqueValues(
      afterComponent,
      "strip_chart_component_id"
    );

    return {
      section: sectionOptions,
      dateMin: minDate,
      dateMax: maxDate,
      structure_type: structureTypeOptions,
      structure: structureOptions,
      strip_chart_component: componentOptions,
      strip_chart_component_id: componentIdOptions,
    };

  }, [data, filters]);

  // ─────────────────────────────────────────────────────────────
  // Filtered Data (table rows) — same cascading filters applied
  // ─────────────────────────────────────────────────────────────
  const filteredData = useMemo(() => {

    return data.filter((row) => {

      const sectionMatch = filters.section
        ? String(row.section || "") === filters.section
        : true;

      let dateMatch = true;

      if (filters.dateFrom || filters.dateTo) {

        const rowDate = parseDateOnly(row.created_date);

        dateMatch = !!rowDate;

        if (dateMatch && filters.dateFrom) {
          dateMatch =
            rowDate >= parseDateOnly(filters.dateFrom);
        }

        if (dateMatch && filters.dateTo) {
          dateMatch =
            dateMatch && rowDate <= parseDateOnly(filters.dateTo);
        }
      }

      const structureTypeMatch = filters.structure_type
        ? String(row.structure_type || "") ===
          filters.structure_type
        : true;

      const structureMatch = filters.structure
        ? String(row.structure || "") === filters.structure
        : true;

      const componentMatch = filters.strip_chart_component
        ? String(row.strip_chart_component || "") ===
          filters.strip_chart_component
        : true;

      const componentIdMatch = filters.strip_chart_component_id
        ? String(row.strip_chart_component_id || "") ===
          filters.strip_chart_component_id
        : true;

      return (
        sectionMatch &&
        dateMatch &&
        structureTypeMatch &&
        structureMatch &&
        componentMatch &&
        componentIdMatch
      );
    });

  }, [data, filters]);

  // ─────────────────────────────────────────────────────────────
  // Page Load
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {

    const segments =
      location.pathname.split("/").filter(Boolean);

    const last =
      segments[segments.length - 1];

    const projectName =
      sessionStorage.getItem("projectName");

    const id =
      last
        ? last
        : sessionStorage.getItem("projectId");

    saveRouteTitle(
      location.pathname,
      projectName
        ? `Site Photos - ${projectName}`
        : "Site Photos"
    );

    if (id) {

      setProjectId(id);

      fetchData(id);
    }

  }, []);

  // ─────────────────────────────────────────────────────────────
  // Keyboard Controls
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {

    const handleKeyDown = (e) => {

      if (galleryOpen) {

        if (e.key === "ArrowRight") {
          nextImage();
        }

        if (e.key === "ArrowLeft") {
          prevImage();
        }

        if (e.key === "Escape") {
          setGalleryOpen(false);
        }
      }

      if (compareModalOpen && e.key === "Escape") {
        setCompareModalOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [
    galleryOpen,
    currentImageIndex,
    galleryImages,
    compareModalOpen
  ]);

  // ─────────────────────────────────────────────────────────────
  // Fetch Data
  // ─────────────────────────────────────────────────────────────
  const fetchData = async (projectId) => {

    try {

      setLoading(true);

      const response = await axios.get(
        `${API_BASE_URL}/execution/site-photos-display`,
        {
          params: {
            projectId,
          },
        }
      );

      console.log(
        "SITE PHOTOS => ",
        response.data
      );

      setData(response.data || []);

    } catch (e) {

      console.error(e);

      setData([]);

    } finally {

      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // Gallery Functions
  // ─────────────────────────────────────────────────────────────
  const openGallery = (row) => {

    const images = row.photos || [];

    setSelectedRow(row);

    setGalleryImages(images);

    setCurrentImageIndex(0);

    setGalleryOpen(true);
  };
  
  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d)) return "—";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const nextImage = () => {

    if (
      currentImageIndex <
      galleryImages.length - 1
    ) {

      setCurrentImageIndex(
        (prev) => prev + 1
      );
    }
  };

  const prevImage = () => {

    if (currentImageIndex > 0) {

      setCurrentImageIndex(
        (prev) => prev - 1
      );
    }
  };

  // Resolve a photo entry (string or { attachment }) to a full URL
  const resolveImageUrl = (image) => {

    if (!image) return "";

    return typeof image === "string"
      ? IMAGE_BASE + image.replace(/^\/+/, "")
      : image?.attachment
        ? IMAGE_BASE + image.attachment.replace(/^\/+/, "")
        : "";
  };

  // ─────────────────────────────────────────────────────────────
  // Compare Photos Functions
  // ─────────────────────────────────────────────────────────────
  const toggleCompareMode = () => {

    if (compareMode) {
      // Cancel compare mode entirely
      setCompareMode(false);
      setSelectedForCompare([]);
    } else {
      setCompareMode(true);
    }
  };

  const isRowSelected = (row) => selectedForCompare.includes(row);

  const toggleRowForCompare = (row) => {

    setSelectedForCompare((prev) => {

      if (prev.includes(row)) {
        return prev.filter((r) => r !== row);
      }

      if (prev.length >= MAX_COMPARE) {
        return prev;
      }

      return [...prev, row];
    });
  };

  const startComparison = () => {

    if (selectedForCompare.length < 2) return;

    setCompareIndices(selectedForCompare.map(() => 0));

    setCompareModalOpen(true);
  };

  const closeComparison = () => {
    setCompareModalOpen(false);
    setCompareFullScreen(false);
  };

  const downloadBoth = () => {

    selectedForCompare.forEach((row, colIndex) => {

      const images = row.photos || [];

      const idx = compareIndices[colIndex] || 0;

      const url = resolveImageUrl(images[idx]);

      if (!url) return;

      const link = document.createElement("a");

      link.href = url;

      link.download = url.split("/").pop() || `photo_${colIndex + 1}`;

      link.target = "_blank";

      link.rel = "noopener noreferrer";

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);
    });
  };

  const compareNextImage = (colIndex) => {

    setCompareIndices((prev) => {

      const updated = [...prev];

      const images = selectedForCompare[colIndex]?.photos || [];

      if (updated[colIndex] < images.length - 1) {
        updated[colIndex] = updated[colIndex] + 1;
      }

      return updated;
    });
  };

  const comparePrevImage = (colIndex) => {

    setCompareIndices((prev) => {

      const updated = [...prev];

      if (updated[colIndex] > 0) {
        updated[colIndex] = updated[colIndex] - 1;
      }

      return updated;
    });
  };

  // ─────────────────────────────────────────────────────────────
  // Styles
  // ─────────────────────────────────────────────────────────────
  const thStyle = {
    padding: "14px",
    background: "#0F5AA6",
    color: "#fff",
    fontSize: 12,
    fontWeight: 700,
    textTransform: "uppercase",
    borderRight: "1px solid rgba(255,255,255,0.1)",
    whiteSpace: "nowrap",
    textAlign: "center",
  };
  
  const tdStyle = {
    padding: "14px",
    borderBottom: `1px solid ${T.gray200}`,
    fontSize: 13,
    color: T.gray800,
    whiteSpace: "nowrap",
    textAlign: "left",
  };

  const filterThStyle = {
    padding: "8px 10px",
    background: "#E6F1FB",
    borderRight: "1px solid rgba(255,255,255,0.4)",
    borderBottom: `2px solid ${T.blue600}`,
  };

  const filterInputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "6px 8px",
    fontSize: 12,
    borderRadius: 6,
    border: `1px solid ${T.gray200}`,
    outline: "none",
    color: T.gray800,
    background: "#fff",
    cursor: "pointer",
  };

  // ─────────────────────────────────────────────────────────────
  // Current Image (View Photos gallery)
  // ─────────────────────────────────────────────────────────────
  const currentImage =
    galleryImages[currentImageIndex];

  const imageUrl = resolveImageUrl(currentImage);

  return (
    <Dashboard>

      <div
        style={{
          padding: 20,
          minHeight: "100vh",
          background: "#F0F2F5",
        }}
      >

        {/* Main Card */}
        <div
          style={{
            background: "#fff",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow:
              "0 4px 14px rgba(15,23,42,0.08)",
          }}
        >

          {/* Header */}
          <div
            style={{
              padding: "18px 22px",
              borderBottom:
                `1px solid ${T.gray200}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >

            <div>

              <h2
                style={{
                  margin: 0,
                  fontSize: 22,
                  color: T.gray800,
                }}
              >
                Site Photos
              </h2>

              <div
                style={{
                  marginTop: 5,
                  fontSize: 13,
                  color: T.gray600,
                }}
              >
                Project ID :
                <strong
                  style={{
                    marginLeft: 5,
                    color: T.blue600,
                  }}
                >
                  {projectId}
                </strong>
              </div>

            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >

              {compareMode && (
                <>
                  <span
                    style={{
                      fontSize: 12,
                      color: T.gray600,
                      fontWeight: 600,
                    }}
                  >
                    {selectedForCompare.length} / {MAX_COMPARE} selected
                  </span>

                  <button
                    onClick={startComparison}
                    disabled={selectedForCompare.length < 2}
                    style={{
                      background: "#16A34A",
                      color: "#fff",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: 8,
                      cursor:
                        selectedForCompare.length < 2
                          ? "not-allowed"
                          : "pointer",
                      opacity:
                        selectedForCompare.length < 2 ? 0.5 : 1,
                      fontWeight: 600,
                      fontSize: 13,
                    }}
                  >
                    Compare Selected
                  </button>
                </>
              )}

              <button
                onClick={toggleCompareMode}
                style={{
                  background: compareMode ? "#fff" : T.blue600,
                  color: compareMode ? "#DC2626" : "#fff",
                  border: compareMode
                    ? "1px solid #DC2626"
                    : `1px solid ${T.blue600}`,
                  padding: "8px 16px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                {compareMode ? "Cancel Compare" : "⇄ Compare Photos"}
              </button>

              <button
                onClick={clearFilters}
                style={{
                  background: "#fff",
                  color: T.blue600,
                  border: `1px solid ${T.blue600}`,
                  padding: "8px 16px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                Clear Filters
              </button>

            </div>

          </div>

          {/* Table */}
          <div
            style={{
              overflowX: "auto",
            }}
          >

            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
              }}
            >

              <thead>

                <tr>

				  {compareMode && (
				    <th style={{ ...thStyle, width: 44 }}>Select</th>
				  )}

				<th style={thStyle}>
				  Section
				</th>				
				   <th style={thStyle}>Date Range</th>
                  <th style={thStyle}>
                    Structure Type
                  </th>

                  <th style={thStyle}>
                    Structure
                  </th>

                  <th style={thStyle}>
                    Structure Component
                  </th>

                  <th style={thStyle}>
                    Component ID
                  </th>

                  <th
                    style={{
                      ...thStyle,
                      textAlign: "center",
                    }}
                  >
                    Photos Count
                  </th>

                  <th
                    style={{
                      ...thStyle,
                      textAlign: "center",
                    }}
                  >
                    View
                  </th>

                </tr>

                {/* Filter Row */}
                <tr>

                  {compareMode && (
                    <th style={filterThStyle}></th>
                  )}

                  <th style={filterThStyle}>
                    <select
                      value={filters.section}
                      onChange={(e) =>
                        handleFilterChange(
                          "section",
                          e.target.value
                        )
                      }
                      style={filterInputStyle}
                    >
                      <option value="">All</option>
                      {filterOptions.section.map(
                        (opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </th>

                  <th style={filterThStyle}>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <input
                        type="date"
                        value={filters.dateFrom}
                        min={filterOptions.dateMin}
                        max={filters.dateTo || filterOptions.dateMax}
                        disabled={!filters.section}
                        onChange={(e) =>
                          handleFilterChange(
                            "dateFrom",
                            e.target.value
                          )
                        }
                        style={{
                          ...filterInputStyle,
                          opacity: !filters.section ? 0.5 : 1,
                          cursor: !filters.section
                            ? "not-allowed"
                            : "pointer",
                        }}
                        title="From date"
                      />
                      <input
                        type="date"
                        value={filters.dateTo}
                        min={filters.dateFrom || filterOptions.dateMin}
                        max={filterOptions.dateMax}
                        disabled={!filters.section}
                        onChange={(e) =>
                          handleFilterChange(
                            "dateTo",
                            e.target.value
                          )
                        }
                        style={{
                          ...filterInputStyle,
                          opacity: !filters.section ? 0.5 : 1,
                          cursor: !filters.section
                            ? "not-allowed"
                            : "pointer",
                        }}
                        title="To date"
                      />
                    </div>
                  </th>

                  <th style={filterThStyle}>
                    <select
                      value={filters.structure_type}
                      disabled={!filters.dateFrom && !filters.dateTo}
                      onChange={(e) =>
                        handleFilterChange(
                          "structure_type",
                          e.target.value
                        )
                      }
                      style={{
                        ...filterInputStyle,
                        opacity:
                          !filters.dateFrom && !filters.dateTo
                            ? 0.5
                            : 1,
                        cursor:
                          !filters.dateFrom && !filters.dateTo
                            ? "not-allowed"
                            : "pointer",
                      }}
                    >
                      <option value="">All</option>
                      {filterOptions.structure_type.map(
                        (opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </th>

                  <th style={filterThStyle}>
                    <select
                      value={filters.structure}
                      disabled={!filters.structure_type}
                      onChange={(e) =>
                        handleFilterChange(
                          "structure",
                          e.target.value
                        )
                      }
                      style={{
                        ...filterInputStyle,
                        opacity: !filters.structure_type
                          ? 0.5
                          : 1,
                        cursor: !filters.structure_type
                          ? "not-allowed"
                          : "pointer",
                      }}
                    >
                      <option value="">All</option>
                      {filterOptions.structure.map(
                        (opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </th>

                  <th style={filterThStyle}>
                    <select
                      value={filters.strip_chart_component}
                      disabled={!filters.structure}
                      onChange={(e) =>
                        handleFilterChange(
                          "strip_chart_component",
                          e.target.value
                        )
                      }
                      style={{
                        ...filterInputStyle,
                        opacity: !filters.structure ? 0.5 : 1,
                        cursor: !filters.structure
                          ? "not-allowed"
                          : "pointer",
                      }}
                    >
                      <option value="">All</option>
                      {filterOptions.strip_chart_component.map(
                        (opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </th>

                  <th style={filterThStyle}>
                    <select
                      value={filters.strip_chart_component_id}
                      disabled={!filters.strip_chart_component}
                      onChange={(e) =>
                        handleFilterChange(
                          "strip_chart_component_id",
                          e.target.value
                        )
                      }
                      style={{
                        ...filterInputStyle,
                        opacity: !filters.strip_chart_component
                          ? 0.5
                          : 1,
                        cursor: !filters.strip_chart_component
                          ? "not-allowed"
                          : "pointer",
                      }}
                    >
                      <option value="">All</option>
                      {filterOptions.strip_chart_component_id.map(
                        (opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </th>

                  <th style={filterThStyle}></th>

                  <th style={filterThStyle}></th>

                </tr>

              </thead>

              <tbody>

                {loading ? (

                  <tr>

                    <td
                      colSpan={compareMode ? 9 : 8}
                      style={{
                        padding: 40,
                        textAlign: "center",
                      }}
                    >
                      Loading...
                    </td>

                  </tr>

                ) : filteredData.length === 0 ? (

                  <tr>

                    <td
                      colSpan={compareMode ? 9 : 8}
                      style={{
                        padding: 40,
                        textAlign: "center",
                      }}
                    >
                      No Site Photos Available
                    </td>

                  </tr>

                ) : (

                  filteredData.map((row, index) => (

                    <tr
                      key={index}
                      style={{
                        transition: "0.2s",
                        background: isRowSelected(row)
                          ? "#EAF3FD"
                          : "transparent",
                      }}
                    >

                      {compareMode && (
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "center",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isRowSelected(row)}
                            disabled={
                              !isRowSelected(row) &&
                              selectedForCompare.length >= MAX_COMPARE
                            }
                            onChange={() => toggleRowForCompare(row)}
                            style={{
                              width: 16,
                              height: 16,
                              cursor: "pointer",
                            }}
                          />
                        </td>
                      )}

                      <td style={tdStyle}>
                        {row.section || "—"}
                      </td>
					  
					  <td style={tdStyle}>
					    {row.created_date
					      ? new Date(row.created_date).toLocaleDateString("en-GB").replace(/\//g, "-")
					      : "—"}
					  </td>					  

                      <td style={tdStyle}>
                        {row.structure_type || "—"}
                      </td>

                      <td style={tdStyle}>
                        {row.structure || "—"}
                      </td>

                      <td style={tdStyle}>
                        {row.strip_chart_component || "—"}
                      </td>

                      <td style={tdStyle}>
                        {row.strip_chart_component_id || "—"}
                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          textAlign: "center",
                        }}
                      >

                        <span
                          style={{
                            background:
                              "#E6F1FB",
                            color:
                              T.blue600,
                            padding:
                              "5px 12px",
                            borderRadius: 20,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {row.photos_count || 0}
                        </span>

                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          textAlign: "center",
                        }}
                      >

                        <button
                          disabled={
                            !row.photos ||
                            row.photos.length === 0
                          }
                          onClick={() =>
                            openGallery(row)
                          }
                          style={{
                            background:
                              T.blue600,
                            color: "#fff",
                            border: "none",
                            padding:
                              "8px 16px",
                            borderRadius: 8,
                            cursor: "pointer",
                            fontWeight: 600,
                            opacity:
                              !row.photos ||
                              row.photos.length === 0
                                ? 0.5
                                : 1,
                          }}
                        >
                          View Photos
                        </button>

                      </td>

                    </tr>

                  ))
                )}

              </tbody>

            </table>

          </div>

        </div>

      </div>

      {/* Gallery Modal */}
      {galleryOpen && (

        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background:
              "rgba(0,0,0,0.82)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >

          <div
            style={{
              width: "95%",
              maxWidth: 1100,
              background: "#fff",
              borderRadius: 16,
              padding: 20,
              position: "relative",
            }}
          >

            {/* Close */}
            <button
              onClick={() =>
                setGalleryOpen(false)
              }
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: "#DC2626",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              ✕
            </button>

            {/* Details */}
            {selectedRow && (

              <div
                style={{
                  marginBottom: 15,
                  paddingBottom: 10,
                  borderBottom:
                    `1px solid ${T.gray200}`,
                }}
              >

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 18,
                    fontSize: 13,
                    color: T.gray600,
                  }}
                >
				<div>
				  <strong>
				    Date:
				  </strong>{" "}
				  {formatDate(selectedRow.created_date)}
				</div>
                  <div>
                    <strong>
                      Section:
                    </strong>{" "}
                    {selectedRow.section}
                  </div>

                  <div>
                    <strong>
                      Structure:
                    </strong>{" "}
                    {selectedRow.structure}
                  </div>

                  <div>
                    <strong>
                      Component:
                    </strong>{" "}
                    {selectedRow.strip_chart_component}
                  </div>

                  <div>
                    <strong>
                      Component ID:
                    </strong>{" "}
                    {selectedRow.strip_chart_component_id}
                  </div>

                </div>

              </div>
            )}

            {/* Image */}
            {galleryImages.length > 0 ? (

              <div
                style={{
                  textAlign: "center",
                }}
              >

                <img
                  src={imageUrl}
                  alt="Site"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "72vh",
                    borderRadius: 12,
                    objectFit: "contain",
                    boxShadow:
                      "0 4px 12px rgba(0,0,0,0.15)",
                  }}
                />

                {/* Controls */}
                <div
                  style={{
                    marginTop: 18,
                    display: "flex",
                    justifyContent:
                      "center",
                    alignItems: "center",
                    gap: 14,
                  }}
                >

                  <button
                    onClick={prevImage}
                    disabled={
                      currentImageIndex === 0
                    }
                    style={{
                      padding:
                        "10px 18px",
                      borderRadius: 8,
                      border:
                        `1px solid ${T.gray200}`,
                      background:
                        "#fff",
                      cursor: "pointer",
                    }}
                  >
                    ← Previous
                  </button>

                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      minWidth: 70,
                      textAlign: "center",
                    }}
                  >
                    {currentImageIndex + 1}
                    /
                    {galleryImages.length}
                  </div>

                  <button
                    onClick={nextImage}
                    disabled={
                      currentImageIndex ===
                      galleryImages.length - 1
                    }
                    style={{
                      padding:
                        "10px 18px",
                      borderRadius: 8,
                      border:
                        `1px solid ${T.gray200}`,
                      background:
                        "#fff",
                      cursor: "pointer",
                    }}
                  >
                    Next →
                  </button>

                </div>

              </div>

            ) : (

              <div
                style={{
                  textAlign: "center",
                  padding: 40,
                  color: T.gray600,
                }}
              >
                No Images Available
              </div>
            )}

          </div>

        </div>
      )}

      {/* Compare Photos Modal */}
      {compareModalOpen && (

        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(15,23,42,0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            padding: compareFullScreen ? 0 : 20,
          }}
        >

          <div
            style={{
              width: compareFullScreen ? "100%" : "90%",
              maxWidth: compareFullScreen ? "100%" : 1000,
              height: compareFullScreen ? "100%" : "auto",
              maxHeight: "94vh",
              background: "#fff",
              borderRadius: compareFullScreen ? 0 : 16,
              position: "relative",
              overflowY: "auto",
              boxShadow: "0 10px 40px rgba(0,0,0,0.25)",
            }}
          >

            {/* Shared details header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                padding: "14px 20px",
                borderBottom: `1px solid ${T.gray200}`,
              }}
            >

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 20,
                  fontSize: 13,
                  color: T.gray800,
                }}
              >
                <div>
                  <strong>Section:</strong>{" "}
                  {selectedForCompare[0]?.section || "—"}
                </div>
                <div>
                  <strong>Structure:</strong>{" "}
                  {selectedForCompare[0]?.structure || "—"}
                </div>
                <div>
                  <strong>Component:</strong>{" "}
                  {selectedForCompare[0]?.strip_chart_component || "—"}
                </div>
                <div>
                  <strong>Component ID:</strong>{" "}
                  {selectedForCompare[0]?.strip_chart_component_id || "—"}
                </div>
              </div>

              <button
                onClick={closeComparison}
                style={{
                  border: "none",
                  background: "none",
                  color: T.gray600,
                  fontSize: 18,
                  cursor: "pointer",
                  lineHeight: 1,
                  padding: 4,
                }}
              >
                ✕
              </button>
            </div>

            {/* Two-up photo comparison */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 0,
                padding: 20,
                position: "relative",
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >

              {selectedForCompare.map((row, colIndex) => {

                const images = row.photos || [];

                const url = resolveImageUrl(images[0]);

                return (

                  <React.Fragment key={colIndex}>

                    <div
                      style={{
                        flex: "1 1 320px",
                        maxWidth: 420,
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >

                      {/* Date */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 13,
                          fontWeight: 700,
                          color: T.gray800,
                          marginBottom: 8,
                        }}
                      >
                        <span>📅</span>
                        <span>Date: {formatDate(row.created_date)}</span>
                      </div>

                      {/* Image */}
                      {url ? (
                        <img
                          src={url}
                          alt="Site"
                          style={{
                            width: "100%",
                            height: compareFullScreen ? 420 : 260,
                            borderRadius: 10,
                            objectFit: "cover",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: compareFullScreen ? 420 : 260,
                            borderRadius: 10,
                            background: T.gray100,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: T.gray600,
                            fontSize: 13,
                          }}
                        >
                          No Images Available
                        </div>
                      )}

                      {/* Photo Details */}
                      <div
                        style={{
                          marginTop: 12,
                          background: T.gray100,
                          border: `1px solid ${T.gray200}`,
                          borderRadius: 10,
                          padding: "10px 14px",
                          fontSize: 12,
                          color: T.gray800,
                          lineHeight: 1.9,
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>
                          Photo Details
                        </div>
                        <div>
                          Structure Type : {row.structure_type || "—"}
                        </div>
                        <div>Structure : {row.structure || "—"}</div>
                        <div>
                          Component : {row.strip_chart_component || "—"}
                        </div>
                        <div>
                          Component ID :{" "}
                          {row.strip_chart_component_id || "—"}
                        </div>
                        <div>Location : {row.section || "—"}</div>
                      </div>

                    </div>

                    {colIndex === 0 && selectedForCompare.length > 1 && (

                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          background: "#fff",
                          border: `1px solid ${T.gray200}`,
                          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          alignSelf: "center",
                          margin: "0 12px",
                          fontSize: 18,
                          color: T.blue600,
                          flexShrink: 0,
                        }}
                      >
                        ⇄
                      </div>
                    )}

                  </React.Fragment>
                );
              })}

            </div>

            {/* Footer actions */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                padding: "0 20px 20px",
              }}
            >

              <button
                onClick={downloadBoth}
                style={{
                  background: "#fff",
                  color: T.gray800,
                  border: `1px solid ${T.gray200}`,
                  padding: "9px 18px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                ⬇ Download Both
              </button>

              <button
                onClick={() => setCompareFullScreen((prev) => !prev)}
                style={{
                  background: T.blue700,
                  color: "#fff",
                  border: "none",
                  padding: "9px 18px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                {compareFullScreen ? "⤢ Exit Full Screen" : "⤢ Full Screen"}
              </button>

            </div>

          </div>

        </div>
      )}

    </Dashboard>
  );
}
