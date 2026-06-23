import React, { useState, useEffect } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './StationComponent.module.css';
import { API_BASE_URL } from "../../../../../config";
const API_BASE = `${API_BASE_URL}/api/station-components`;


export default function StationComponent() {
  const [data, setData] = useState([]);        // will hold { id, componentName }
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);       // id of component being edited
  const [editIndex, setEditIndex] = useState(null); // index in data array (optional)
  const [formData, setFormData] = useState({ componentName: "" });
  const [updateData, setUpdateData] = useState({ componentName: "" });
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});

  // ---------------------- FETCH ALL COMPONENTS ----------------------
  const fetchComponents = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE);
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        // Map backend fields to frontend friendly format
        const mapped = result.data.map(item => ({
          id: item.id,
          componentName: item.componentName
        }));
        setData(mapped);
      } else {
        throw new Error(result.message || "Failed to fetch activities");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire("Error", "Could not load station components", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComponents();
  }, []);

  // ---------------------- VALIDATION (local, avoids duplicate names) ----------------------
  const validate = (values, isUpdate = false) => {
    const obj = {};
    if (!values.componentName.trim()) {
      obj.componentName = "Component name is required";
    }
    // check duplicate (case-insensitive) – skip current item when updating
    const duplicate = data.some((item, idx) => {
      if (isUpdate && idx === editIndex) return false;
      return item.componentName.toLowerCase() === values.componentName.toLowerCase();
    });
    if (duplicate) {
      obj.componentName = "Component already exists";
    }
    return obj;
  };

  // ---------------------- ADD COMPONENT ----------------------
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
        body: JSON.stringify({ componentName: formData.componentName })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Add failed");
      }
      // refresh list after successful add
      await fetchComponents();
      setShowModal(false);
      setFormData({ componentName: "" });
      Swal.fire("Success", "Component added successfully", "success");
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
    setUpdateData({ componentName: item.componentName });
    setShowUpdateModal(true);
  };

  // ---------------------- UPDATE COMPONENT ----------------------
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
        body: JSON.stringify({ componentName: updateData.componentName })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed");
      }
      await fetchComponents();
      setShowUpdateModal(false);
      Swal.fire("Updated", "Component updated successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- DELETE COMPONENT ----------------------
  const handleDelete = async (index) => {
    const item = data[index];
    const confirm = await Swal.fire({
      title: "Are you sure?",
      text: `Delete "${item.componentName}"?`,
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
      await fetchComponents();
      Swal.fire("Deleted", "Component deleted successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ---------------------- FILTER (local) ----------------------
  const filteredData = data.filter(item =>
    item.componentName.toLowerCase().includes(search.toLowerCase())
  );

  // ---------------------- RENDER ----------------------
  if (loading) {
    return <div className={styles.container}>Loading station components...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Station Component</h2>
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
              <FaPlusCircle /> Add Component
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search components..."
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
                  <th>Component Name</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{item.componentName}</td>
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
              <span>Add Component</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Component Name</label>
                  <input
                    type="text"
                    value={formData.componentName}
                    onChange={(e) =>
                      setFormData({ ...formData, componentName: e.target.value })
                    }
                  />
                  {errors.componentName && (
                    <span className="error-msg">{errors.componentName}</span>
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
              <span>Update Component</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Component Name</label>
                  <input
                    type="text"
                    value={updateData.componentName}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, componentName: e.target.value })
                    }
                  />
                  {updateErrors.componentName && (
                    <span className="error-msg">{updateErrors.componentName}</span>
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