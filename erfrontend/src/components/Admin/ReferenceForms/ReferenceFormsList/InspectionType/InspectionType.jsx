import React, { useState, useEffect, useCallback } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './InspectionType.module.css';
import { API_BASE_URL } from "../../../../../config";
const BASE_URL = `${API_BASE_URL}/api/inspection/types`;



export default function InspectionType() {

  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const [formData, setFormData] = useState({ type: "" });
  const [updateData, setUpdateData] = useState({ type: "" });
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});

  /* ================= FETCH ALL ================= */

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(BASE_URL);
      if (!res.ok) throw new Error("Failed to fetch inspection types");
      const json = await res.json();
      // Map camelCase response fields to local shape
      const mapped = json.map((item) => ({
        id: item.inspTypeId,
        type: item.type,
      }));
      setData(mapped);
    } catch (err) {
      Swal.fire("Error", err.message || "Could not load data", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  /* ================= VALIDATION ================= */

  const validate = (values, isUpdate = false) => {
    const obj = {};

    if (!values.type.trim()) {
      obj.type = "Type is required";
    } else if (values.type.trim().length > 30) {
      obj.type = "Type must be ≤ 30 characters";
    }

    // Client-side duplicate check (server also validates)
    const duplicate = data.some((d) => {
      if (isUpdate && d.id === editItem?.id) return false;
      return d.type.toLowerCase() === values.type.trim().toLowerCase();
    });

    if (duplicate) {
      obj.type = "Type already exists";
    }

    return obj;
  };

  /* ================= ADD ================= */

  const handleAdd = async () => {
    const validation = validate(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: formData.type.trim() }),
      });

      const json = await res.json();

      if (!res.ok) {
        // Server returned a validation / conflict error
        setErrors({ type: json.error || "Failed to add type" });
        return;
      }

      // Prepend new record to local state (no need to re-fetch)
      setData((prev) => [{ id: json.inspTypeId, type: json.type }, ...prev]);

      setShowModal(false);
      setFormData({ type: "" });
      setErrors({});

      Swal.fire("Success", "Inspection Type Added Successfully", "success");

    } catch (err) {
      Swal.fire("Error", err.message || "Network error", "error");
    } finally {
      setSaving(false);
    }
  };

  /* ================= EDIT (open modal) ================= */

  const handleEdit = (item) => {
    setEditItem(item);
    setUpdateData({ type: item.type });
    setUpdateErrors({});
    setShowUpdateModal(true);
  };

  /* ================= UPDATE ================= */

  const handleUpdate = async () => {
    const validation = validate(updateData, true);
    if (Object.keys(validation).length > 0) {
      setUpdateErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${BASE_URL}/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: updateData.type.trim() }),
      });

      const json = await res.json();

      if (!res.ok) {
        setUpdateErrors({ type: json.error || "Failed to update type" });
        return;
      }

      // Update local state
      setData((prev) =>
        prev.map((d) =>
          d.id === editItem.id ? { id: json.inspTypeId, type: json.type } : d
        )
      );

      setShowUpdateModal(false);
      setEditItem(null);
      setUpdateErrors({});

      Swal.fire("Updated", "Inspection Type Updated Successfully", "success");

    } catch (err) {
      Swal.fire("Error", err.message || "Network error", "error");
    } finally {
      setSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this inspection type?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${BASE_URL}/${item.id}`, { method: "DELETE" });
      const json = await res.json(); // ✅ always parse json first

      if (!res.ok) {
       
        if (res.status === 409) {
          Swal.fire({
            title: "Cannot Delete",
            text: json.error,
            icon: "warning",
            confirmButtonColor: "#d33",
          });
        } else {
          Swal.fire("Error", json.error || "Failed to delete", "error");
        }
        return;
      }

      setData((prev) => prev.filter((d) => d.id !== item.id));
      Swal.fire("Deleted", "Inspection Type Deleted", "success");

    } catch (err) {
      Swal.fire("Error", err.message || "Network error", "error");
    }
  };

  /* ================= FILTER ================= */

  const filteredData = data.filter((item) =>
    item.type.toLowerCase().includes(search.toLowerCase())
  );

  /* ================= RENDER ================= */

  return (
    <div className={styles.container}>

      <div className="card">

        <div className="formHeading">
          <h2 className="center-align">Inspection Type</h2>
        </div>

        <div className="innerPage">

          {/* TOP ACTIONS */}
          <div className={styles.topActions}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setErrors({});
                setFormData({ type: "" });
                setShowModal(true);
              }}
            >
              <FaPlusCircle />
              &nbsp; Add Type
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search inspection types..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <span className={styles.clear} onClick={() => setSearch("")}>
                <FaTimes />
              </span>
            )}
          </div>

          {/* TABLE */}
          <div className={`dataTable ${styles.tableWrapper}`}>

            {loading ? (
              <p className="center-align p-20">Loading...</p>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th className={styles.actionCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.length > 0 ? (
                    filteredData.map((item) => (
                      <tr key={item.id}>
                        <td>{item.type}</td>
                        <td className={styles.actionCol}>
                          <div className={styles.actionButtons}>
                            <button
                              className={styles.editBtn}
                              onClick={() => handleEdit(item)}
                            >
                              <FaEdit />
                            </button>
                            <button
                              className={styles.deleteBtn}
                              onClick={() => handleDelete(item)}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="2" className="center-align p-20">
                        No records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

          </div>

          {/* FOOTER */}
          <div className={`center-align ${styles.footerText}`}>
            Showing {filteredData.length} of {data.length} records
          </div>

        </div>
      </div>

      {/* ================= ADD MODAL ================= */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>

            <div className={styles.modalHeader}>
              <span>Add Inspection Type</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowModal(false)}
              />
            </div>

            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Type</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={formData.type}
                    onChange={(e) => {
                      setFormData({ ...formData, type: e.target.value });
                      setErrors({});
                    }}
                  />
                  {errors.type && (
                    <span className="error-msg">{errors.type}</span>
                  )}
                </div>
              </div>

              <div className={styles.modalActions}>
                <button
                  className={styles.saveBtn}
                  onClick={handleAdd}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "ADD"}
                </button>
                <button
                  className={styles.cancelBtn}
                  onClick={() => setShowModal(false)}
                >
                  CANCEL
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================= UPDATE MODAL ================= */}
      {showUpdateModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>

            <div className={styles.modalHeader}>
              <span>Update Inspection Type</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />
            </div>

            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Type</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={updateData.type}
                    onChange={(e) => {
                      setUpdateData({ ...updateData, type: e.target.value });
                      setUpdateErrors({});
                    }}
                  />
                  {updateErrors.type && (
                    <span className="error-msg">{updateErrors.type}</span>
                  )}
                </div>
              </div>

              <div className={styles.modalActions}>
                <button
                  className={styles.saveBtn}
                  onClick={handleUpdate}
                  disabled={saving}
                >
                  {saving ? "Updating..." : "UPDATE"}
                </button>
                <button
                  className={styles.cancelBtn}
                  onClick={() => setShowUpdateModal(false)}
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