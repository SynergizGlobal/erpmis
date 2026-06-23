import React, { useState, useEffect } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './FormationActivity.module.css';
import { API_BASE_URL } from "../../../../../config";
const API_BASE = `${API_BASE_URL}/api/formation-activities`;


export default function FormationActivity() {
  const [data, setData] = useState([]);        // will hold { id, activityName }
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);       // id of activity being edited
  const [editIndex, setEditIndex] = useState(null); // index in data array (optional)
  const [formData, setFormData] = useState({ activityName: "" });
  const [updateData, setUpdateData] = useState({ activityName: "" });
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});

  // ---------------------- FETCH ALL ACTIVITIES ----------------------
  const fetchActivities = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE);
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        // Map backend fields to frontend friendly format
        const mapped = result.data.map(item => ({
          id: item.id,
          activityName: item.activityName
        }));
        setData(mapped);
      } else {
        throw new Error(result.message || "Failed to fetch activities");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire("Error", "Could not load formation activities", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  // ---------------------- VALIDATION (local, avoids duplicate names) ----------------------
  const validate = (values, isUpdate = false) => {
    const obj = {};
    if (!values.activityName.trim()) {
      obj.activityName = "Activity name is required";
    }
    // check duplicate (case-insensitive) – skip current item when updating
    const duplicate = data.some((item, idx) => {
      if (isUpdate && idx === editIndex) return false;
      return item.activityName.toLowerCase() === values.activityName.toLowerCase();
    });
    if (duplicate) {
      obj.activityName = "Activity already exists";
    }
    return obj;
  };

  // ---------------------- ADD ACTIVITY ----------------------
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
        body: JSON.stringify({ activityName: formData.activityName })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Add failed");
      }
      // refresh list after successful add
      await fetchActivities();
      setShowModal(false);
      setFormData({ activityName: "" });
      Swal.fire("Success", "Activity added successfully", "success");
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
    setUpdateData({ activityName: item.activityName });
    setShowUpdateModal(true);
  };

  // ---------------------- UPDATE ACTIVITY ----------------------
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
        body: JSON.stringify({ activityName: updateData.activityName })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed");
      }
      await fetchActivities();
      setShowUpdateModal(false);
      Swal.fire("Updated", "Activity updated successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- DELETE ACTIVITY ----------------------
  const handleDelete = async (index) => {
    const item = data[index];
    const confirm = await Swal.fire({
      title: "Are you sure?",
      text: `Delete "${item.activityName}"?`,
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
      await fetchActivities();
      Swal.fire("Deleted", "Activity deleted successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ---------------------- FILTER (local) ----------------------
  const filteredData = data.filter(item =>
    item.activityName.toLowerCase().includes(search.toLowerCase())
  );

  // ---------------------- RENDER ----------------------
  if (loading) {
    return <div className={styles.container}>Loading formation activities...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Formation Activity</h2>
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
              <FaPlusCircle /> Add Activity
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search activities..."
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
                  <th>Activity Name</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{item.activityName}</td>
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
              <span>Add Activity</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Activity Name</label>
                  <input
                    type="text"
                    value={formData.activityName}
                    onChange={(e) =>
                      setFormData({ ...formData, activityName: e.target.value })
                    }
                  />
                  {errors.activityName && (
                    <span className="error-msg">{errors.activityName}</span>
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
              <span>Update Activity</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Activity Name</label>
                  <input
                    type="text"
                    value={updateData.activityName}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, activityName: e.target.value })
                    }
                  />
                  {updateErrors.activityName && (
                    <span className="error-msg">{updateErrors.activityName}</span>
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