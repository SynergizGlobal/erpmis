import React, { useEffect, useState } from "react";
import styles from "./DrawingType.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function DrawingType() {
  const [data, setData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [drawingType, setDrawingType] = useState("");
  const [drawingCode, setDrawingCode] = useState("");
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);
  const [columns, setColumns] = useState([]);

  /* ================= HELPER ================= */
  const getTotalCount = (row) =>
    Object.values(row.counts).reduce((a, b) => a + b, 0);

  /* ================= FETCH ================= */
  const fetchDrawingTypes = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/drawing-type`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const json = await res.json();

      const drawingTypeList = json.drawingTypeList || [];
      const tablesList = json.drawingTypeDetails?.tablesList || [];
      const countList = json.drawingTypeDetails?.countList || [];

      /* ---- DISTINCT FK TABLE NAMES ---- */
      const columnNames = [
        ...new Set(tablesList.map((t) => t?.tName).filter(Boolean)),
      ];

      setColumns(columnNames);

      /* ---- drawing_type | table -> count ---- */
      const countMap = {};
      countList.forEach((c) => {
        if (c?.drawing_type && c?.tName) {
          countMap[`${c.drawing_type}|${c.tName}`] = Number(c.count || 0);
        }
      });

      /* ---- MERGE DATA ---- */
      const merged = drawingTypeList.map((d, idx) => {
        const counts = {};
        columnNames.forEach((col) => {
          counts[col] = countMap[`${d.drawing_type}|${col}`] || 0;
        });

        return {
          id: idx + 1,
          drawingType: d.drawing_type ?? "",
          drawingCode: d.drawing_code ?? "",
          counts,
        };
      });

      setData(merged);
    } catch (err) {
      console.error("Failed to load Drawing Type", err);
    }
  };

  useEffect(() => {
    fetchDrawingTypes();
  }, []);

  /* ================= FILTER ================= */
  const filteredData = data.filter((item) => {
    const term = search.toLowerCase();
    return (
      (item.drawingType || "").toLowerCase().includes(term) ||
      (item.drawingCode || "").toLowerCase().includes(term) ||
      String(item.counts || "").includes(term)
    );
  });

  /* ================= DUPLICATE CHECKS ================= */
  const isDuplicateType = (value, excludeRow = null) => {
    const normalized = value.trim().toLowerCase();
    return data.some(
      (row) =>
        row.drawingType.toLowerCase() === normalized &&
        (!excludeRow || row.id !== excludeRow.id)
    );
  };

  const isDuplicateCode = (value, excludeRow = null) => {
    const normalized = value.trim().toLowerCase();
    return data.some(
      (row) =>
        row.drawingCode.toLowerCase() === normalized &&
        (!excludeRow || row.id !== excludeRow.id)
    );
  };

  /* ================= ADD ================= */
  const handleAddClick = () => {
    setMode("add");
    setDrawingType("");
    setDrawingCode("");
    setSelectedRow(null);
    setShowModal(true);
  };

  /* ================= EDIT ================= */
  const handleEditClick = (row) => {
    setMode("edit");
    setDrawingType(row.drawingType);
    setDrawingCode(row.drawingCode);
    setSelectedRow(row);
    setShowModal(true);
  };

  /* ================= SAVE ================= */
  const handleSave = async () => {
    const typeTrimmed = drawingType.trim();
    const codeTrimmed = drawingCode.trim();

    if (!typeTrimmed) {
      window.alert("Drawing Type is required");
      return;
    }
    if (!codeTrimmed) {
      window.alert("Drawing Code is required");
      return;
    }

    // Duplicate validation
    if (mode === "add") {
      if (isDuplicateType(typeTrimmed)) {
        window.alert("Drawing Type already exists");
        return;
      }
      if (isDuplicateCode(codeTrimmed)) {
        window.alert("Drawing Code already exists");
        return;
      }
    } else if (mode === "edit" && selectedRow) {
      if (isDuplicateType(typeTrimmed, selectedRow)) {
        window.alert("Drawing Type already exists");
        return;
      }
      if (isDuplicateCode(codeTrimmed, selectedRow)) {
        window.alert("Drawing Code already exists");
        return;
      }
    }

    const formData = new FormData();

    if (mode === "add") {
      formData.append("drawing_type", typeTrimmed);
      formData.append("drawing_code", codeTrimmed);

      await fetch(`${API_BASE_URL}/add-drawing-type`, {
        method: "POST",
        body: formData,
      });

      window.alert("Drawing Type added successfully.");
    } else if (mode === "edit" && selectedRow) {
      formData.append("value_old", selectedRow.drawingType);
      formData.append("value_new", typeTrimmed);
      formData.append("drawing_code_old", selectedRow.drawingCode);
      formData.append("drawing_code_new", codeTrimmed);

      await fetch(`${API_BASE_URL}/update-drawing-type`, {
        method: "POST",
        body: formData,
      });

      window.alert("Drawing Type updated successfully.");
    }

    setShowModal(false);
    setDrawingType("");
    setDrawingCode("");
    setSelectedRow(null);
    fetchDrawingTypes();
  };

  /* ================= DELETE ================= */
  const handleDelete = async (row) => {
    if (getTotalCount(row) > 0) {
      window.alert("Cannot delete. Drawing Type is in use.");
      return;
    }

    if (!window.confirm(`Delete "${row.drawingType}" ?`)) return;

    const formData = new FormData();
    formData.append("drawing_type", row.drawingType);

    await fetch(`${API_BASE_URL}/delete-drawing-type`, {
      method: "POST",
      body: formData,
    });

    window.alert("Drawing Type deleted successfully.");
    fetchDrawingTypes();
  };

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Drawing Type</h2>
        </div>

        <div className="innerPage">
          <div className={styles.topActions}>
            <button className="btn btn-primary" onClick={handleAddClick}>
              + Add Drawing Type
            </button>
          </div>

          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <span className={styles.clear} onClick={() => setSearch("")}>
                ✕
              </span>
            )}
          </div>

          <div className={`dataTable ${styles.tableWrapper}`}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Drawing Type</th>
                  <th>Drawing Code</th>
                  {columns.map((c) => (
                    <th key={c}>{c.toUpperCase()}</th>
                  ))}
                  <th className={styles.actionCol}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row) => (
                  <tr key={row.id}>
                    <td>{row.drawingType}</td>
                    <td>{row.drawingCode}</td>
                    {columns.map((c) => (
                      <td key={c}>
                        {row.counts[c] ? `(${row.counts[c]})` : ""}
                      </td>
                    ))}
                    <td className={styles.actionCol}>
                      <button
                        className={styles.editBtn}
                        onClick={() => handleEditClick(row)}
                      >
                        <FaEdit />
                      </button>
                      {getTotalCount(row) === 0 && (
                        <button
                          className={styles.deleteBtn}
                          onClick={() => handleDelete(row)}
                        >
                          <FaTrash />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={columns.length + 3} className="center-align">
                      No records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.footerText}>
            Showing {filteredData.length} of {data.length} entries
          </div>
        </div>
      </div>

      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>{mode === "add" ? "Add" : "Edit"} Drawing Type</span>
              <span className={styles.close} onClick={() => setShowModal(false)}>
                ✕
              </span>
            </div>

            <div className={styles.modalBody}>
              <input
                type="text"
                value={drawingType}
                onChange={(e) => setDrawingType(e.target.value)}
                placeholder="Drawing Type"
              />
              <input
                type="text"
                value={drawingCode}
                onChange={(e) => setDrawingCode(e.target.value)}
                placeholder="Drawing Code"
              />

              <div className={styles.modalActions}>
                <button className="btn btn-primary" onClick={handleSave}>
                  {mode === "add" ? "ADD" : "UPDATE"}
                </button>
                <button
                  className="btn btn-white"
                  onClick={() => setShowModal(false)}
                >
                  CANCEL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}