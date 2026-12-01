import React, { useState, useEffect } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './RfiItem.module.css';
import { API_BASE_URL } from "../../../../../config";
const API_BASE = `${API_BASE_URL}/api/items`;


export default function RfiItem() {
  const [data, setData] = useState([]);        // will hold { id, item }
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);       // id of item being edited
  const [editIndex, setEditIndex] = useState(null); // index in data array (optional)
  const [formData, setFormData] = useState({ item: "" });
  const [updateData, setUpdateData] = useState({ item: "" });
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});

  // ---------------------- FETCH ALL ITEMS ----------------------
  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE);
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        // Map backend fields to frontend friendly format
        // NOTE: ItemDTO exposes `id` (not `itemId`) — matches getId()/setId()
        const mapped = result.data.map(item => ({
          id: item.id,
          item: item.item
        }));
        setData(mapped);
      } else {
        throw new Error(result.message || "Failed to fetch items");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire("Error", "Could not load items", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // ---------------------- VALIDATION (local, avoids duplicate names) ----------------------
  const validate = (values, isUpdate = false) => {
    const obj = {};
    if (!values.item.trim()) {
      obj.item = "Item is required";
    }
    // check duplicate (case‑insensitive) – skip current item when updating
    const duplicate = data.some((entry, idx) => {
      if (isUpdate && idx === editIndex) return false;
      return entry.item.toLowerCase() === values.item.toLowerCase();
    });
    if (duplicate) {
      obj.item = "Item already exists";
    }
    return obj;
  };

  // ---------------------- ADD ITEM ----------------------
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
        body: JSON.stringify({ item: formData.item })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Add failed");
      }
      // refresh list after successful add
      await fetchItems();
      setShowModal(false);
      setFormData({ item: "" });
      Swal.fire("Success", "Item added successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- EDIT (open update modal) ----------------------
  const handleEdit = (entry, index) => {
    setEditId(entry.id);
    setEditIndex(index);
    setUpdateData({ item: entry.item });
    setShowUpdateModal(true);
  };

  // ---------------------- UPDATE ITEM ----------------------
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
        body: JSON.stringify({ item: updateData.item })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed");
      }
      await fetchItems();
      setShowUpdateModal(false);
      Swal.fire("Updated", "Item updated successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------- DELETE ITEM ----------------------
  const handleDelete = async (index) => {
    const entry = data[index];
    const confirm = await Swal.fire({
      title: "Are you sure?",
      text: `Delete "${entry.item}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete"
    });
    if (!confirm.isConfirmed) return;

    try {
      const response = await fetch(`${API_BASE}/${entry.id}`, {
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
      await fetchItems();
      Swal.fire("Deleted", "Item deleted successfully", "success");
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ---------------------- FILTER (local) ----------------------
  const filteredData = data.filter(entry =>
    entry.item.toLowerCase().includes(search.toLowerCase())
  );

  // ---------------------- RENDER ----------------------
  if (loading) {
    return <div className={styles.container}>Loading items...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Item</h2>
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
              <FaPlusCircle /> Add Item
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search items..."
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
                  <th>Item</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((entry, idx) => (
                    <tr key={entry.id}>
                      <td>{entry.item}</td>
                      <td className={styles.actionCol}>
                        <div className={styles.actionButtons}>
                          <button
                            className={styles.editBtn}
                            onClick={() => handleEdit(entry, idx)}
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
              <span>Add Item</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Item</label>
                  <input
                    type="text"
					placeholder="Enter text"
                    value={formData.item}
                    onChange={(e) =>
                      setFormData({ ...formData, item: e.target.value })
                    }
                  />
                  {errors.item && (
                    <span className="error-msg">{errors.item}</span>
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
              <span>Update Item</span>
              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Item</label>
                  <input
                    type="text"
                    value={updateData.item}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, item: e.target.value })
                    }
                  />
                  {updateErrors.item && (
                    <span className="error-msg">{updateErrors.item}</span>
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
