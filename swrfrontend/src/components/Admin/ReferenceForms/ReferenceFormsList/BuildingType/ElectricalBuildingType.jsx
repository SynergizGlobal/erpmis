import React, { useState, useEffect } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './ElectricalBuildingType.module.css';
import { API_BASE_URL } from "../../../../../config";
const API_BASE = `${API_BASE_URL}/api/electrical-building-types`;


export default function ElectricalBuildingType() {
  const [data, setData] = useState([]);        // will hold { id, buildingType }
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);       // id of building type being edited
  const [editIndex, setEditIndex] = useState(null); // index in data array (optional)
  const [formData, setFormData] = useState({ buildingType: "" });
  const [updateData, setUpdateData] = useState({ buildingType: "" });
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});

  // ---------------------- FETCH ALL BUILDING TYPES ----------------------
  const fetchBuildingTypes = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE);
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        // Map backend fields to frontend friendly format
        const mapped = result.data.map(item => ({
          id: item.id,
          buildingType: item.buildingType
        }));
        setData(mapped);
      } else {
        throw new Error(result.message || "Failed to fetch activities");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire("Error", "Could not load electrical building types", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildingTypes();
  }, []);

  // ---------------------- VALIDATION (local, avoids duplicate names) ----------------------
  const validate = (values, isUpdate = false) => {
    const obj = {};
    if (!values.buildingType.trim()) {
      obj.buildingType = "Building type is required";
    }
    // check duplicate (case-insensitive) – skip current item when updating
    const duplicate = data.some((item, idx) => {
      if (isUpdate && idx === editIndex) return false;
      return item.buildingType.toLowerCase() === values.buildingType.toLowerCase();
    });
    if (duplicate) {
      obj.buildingType = "Building type already exists";
    }
    return obj;
  };

  // ---------------------- ADD BUILDING TYPE ----------------------
  const handleAdd = async () => {
    const validation = validate(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buildingType: formData.buildingType })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Add failed");
      }
      // refresh list after successful add
      await fetchBuildingTypes();
      setShowModal(false);
      setFormData({ buildingType: "" });
      Swal.fire("Success", "Building type added successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- EDIT (open update modal) ----------------------
  const handleEdit = (item, index) => {
    setEditId(item.id);
    setEditIndex(index);
    setUpdateData({ buildingType: item.buildingType });
    setShowUpdateModal(true);
  };

  // ---------------------- UPDATE BUILDING TYPE ----------------------
  const handleUpdate = async () => {
    const validation = validate(updateData, true);
    if (Object.keys(validation).length > 0) {
      setUpdateErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_BASE}/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buildingType: updateData.buildingType })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed");
      }
      await fetchBuildingTypes();
      setShowUpdateModal(false);
      Swal.fire("Updated", "Building type updated successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- DELETE BUILDING TYPE ----------------------
  const handleDelete = async (index) => {
    const item = data[index];
    const confirm = await Swal.fire({
      title: "Are you sure?",
      text: `Delete "${item.buildingType}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete"
    });
    if (!confirm.isConfirmed) return;

    try {
      const response = await fetch(`${API_BASE}/${item.id}`, {
        method: "DELETE"
      });
      const result = await response.json();
      if (response.status === 409) {
        Swal.fire({
          title: "Cannot Delete",
          text: result.message,
          icon: "warning",
          confirmButtonColor: "#d33",
        });
        return;
      }
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Delete failed");
      }
      await fetchBuildingTypes();
      Swal.fire("Deleted", "Building type deleted successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ---------------------- FILTER (local) ----------------------
  const filteredData = data.filter(item =>
    item.buildingType.toLowerCase().includes(search.toLowerCase())
  );

  // ---------------------- RENDER ----------------------
  if (loading) {
    return <div className={styles.container}>Loading electrical building types...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Electrical Building Type</h2>
        </div>
        <div className="innerPage">
          {/* TOP ACTIONS */}
          <div className={styles.topActions}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setErrors({});
                setShowModal(true);
              }}
            >
              <FaPlusCircle /> Add Building Type
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search building types..."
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
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Building Type</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{item.buildingType}</td>
                      <td className={styles.actionCol}>
                        <div className={styles.actionButtons}>
                          <button
                            className={styles.editBtn}
                            onClick={() => handleEdit(item, idx)}
                          >
                            <FaEdit />
                          </button>
                          <button
                            className={styles.deleteBtn}
                            onClick={() => handleDelete(idx)}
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
          </div>

          <div className={`center-align ${styles.footerText}`}>
            Showing {filteredData.length} of {data.length} records
          </div>
        </div>
      </div>

      {/* ADD MODAL */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>Add Building Type</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Building Type</label>
                  <input
                    type="text"
                    value={formData.buildingType}
                    onChange={(e) =>
                      setFormData({ ...formData, buildingType: e.target.value })
                    }
                  />
                  {errors.buildingType && (
                    <span className="error-msg">{errors.buildingType}</span>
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

      {/* UPDATE MODAL */}
      {showUpdateModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>Update Building Type</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Building Type</label>
                  <input
                    type="text"
                    value={updateData.buildingType}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, buildingType: e.target.value })
                    }
                  />
                  {updateErrors.buildingType && (
                    <span className="error-msg">{updateErrors.buildingType}</span>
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