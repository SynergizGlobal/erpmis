import React, { useState, useEffect } from "react";
import { FaEdit, FaTrash, FaTimes, FaPlusCircle } from "react-icons/fa";
import Swal from "sweetalert2";
import styles from "./InspectionItems.module.css";
import { API_BASE_URL } from "../../../../../config";
const API_ENDPOINT = `${API_BASE_URL}/api/inspection-items`;


export default function InspectionItems() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editItem, setEditItem] = useState(null); // store full item, not just index

  const emptyForm = { structureTypeFk: "", itemCode: "", itemName: "" };
  const [formData, setFormData] = useState(emptyForm);
  const [updateData, setUpdateData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [updateErrors, setUpdateErrors] = useState({});
  const [structureTypes, setStructureTypes] = useState([]);

  // ---------- Fetch all items ----------
  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_ENDPOINT);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        Swal.fire("Error", json.message || "Failed to fetch items", "error");
      }
    } catch (err) {
      Swal.fire("Error", "Could not connect to server", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // fetch structure type dropdown list
    fetch(`${API_BASE_URL}/api/inspection-items/get-structureTypeFk`)
      .then(res => res.json())
      .then(data => setStructureTypes(data))
      .catch(() => {});
  }, []);
  
  // ---------- Validation ----------
  const validate = (values, isUpdate = false) => {
    const obj = {};
	if (!values.structureTypeFk) obj.structureTypeFk = "Structure Type is required";
    if (!values.itemCode.trim()) obj.itemCode = "Item Code is required";
    if (!values.itemName.trim()) obj.itemName = "Item Name is required";

    // client‑side duplicate check (server will enforce uniqueness anyway)
    const duplicate = data.some((d) => {
      if (isUpdate && editItem && d.itemId === editItem.itemId) return false;
      return d.itemCode.toLowerCase() === values.itemCode.trim().toLowerCase();
    });
    if (duplicate) obj.itemCode = "Item Code already exists";

    return obj;
  };

  // ---------- ADD ----------
  const handleAdd = async () => {
    const validation = validate(formData);
    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    const payload = {
      structureTypeFk: (formData.structureTypeFk),
      itemCode: formData.itemCode.trim(),
      itemName: formData.itemName.trim(),
    };

    setSaving(true);
    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to add item");
      }

      setData([json.data, ...data]); // add the returned saved item
      setShowModal(false);
      setFormData(emptyForm);
      Swal.fire("Success", "Item added successfully", "success");
    } catch (err) {
      setErrors({ general: err.message });
    } finally {
      setSaving(false);
    }
  };

  // ---------- EDIT ----------
  const handleEdit = (item) => {
    setEditItem(item);
    setUpdateData({
      structureTypeFk: item.structureTypeFk.toString(),
      itemCode: item.itemCode,
      itemName: item.itemName,
    });
    setUpdateErrors({});
    setShowUpdateModal(true);
  };

  // ---------- UPDATE ----------
  const handleUpdate = async () => {
    const validation = validate(updateData, true);
    if (Object.keys(validation).length) {
      setUpdateErrors(validation);
      return;
    }

    const payload = {
      itemId: editItem.itemId,
      structureTypeFk:(updateData.structureTypeFk),
      itemCode: updateData.itemCode.trim(),
      itemName: updateData.itemName.trim(),
    };

    setSaving(true);
    try {
      const res = await fetch(`${API_ENDPOINT}/${editItem.itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Update failed");
      }

      // update local list
      setData((prev) =>
        prev.map((d) => (d.itemId === editItem.itemId ? json.data : d))
      );
      setShowUpdateModal(false);
      Swal.fire("Updated", "Item updated successfully", "success");
    } catch (err) {
      setUpdateErrors({ general: err.message });
    } finally {
      setSaving(false);
    }
  };

  // ---------- DELETE ----------
  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${API_ENDPOINT}/${item.itemId}`, {
        method: "DELETE",
      });
      const json = await res.json();
	  if (res.status === 409) {
	      Swal.fire({
	        title: "Cannot Delete",
	        text: json.message,
	        icon: "warning",
	        confirmButtonColor: "#d33",
	      });
	      return;
	    }
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }
      setData((prev) => prev.filter((d) => d.itemId !== item.itemId));
      Swal.fire("Deleted", "Item deleted", "success");
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  };

  // ---------- Filter ----------
  const filteredData = data.filter((item) =>
    `${item.structureTypeFk} ${item.itemCode} ${item.itemName}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="center-align p-20">Loading...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Inspection Items</h2>
        </div>

        <div className="innerPage">
          {/* Top Actions */}
          <div className={styles.topActions}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setErrors({});
                setShowModal(true);
              }}
            >
              <FaPlusCircle /> &nbsp; Add Inspection Item
            </button>
          </div>

          {/* Search */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search inspection items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <span className={styles.clear} onClick={() => setSearch("")}>
                <FaTimes />
              </span>
            )}
          </div>

          {/* Table */}
          <div className={`dataTable ${styles.tableWrapper}`}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Structure Type</th>
                  <th>Item Code</th>
                  <th>Item Name</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((item) => (
                    <tr key={item.itemId}>
                      <td>{item.structureTypeFk}</td>
                      <td>{item.itemCode}</td>
                      <td>{item.itemName}</td>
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
                    <td colSpan="4" className="center-align p-20">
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

      {/* ================= ADD MODAL ================= */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>Add Inspection Item</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Structure Type </label>
				  <select
				    value={formData.structureTypeFk}
				    onChange={(e) =>
				      setFormData({ ...formData, structureTypeFk: e.target.value })
				    }
				  >
				    <option value="">-- Select Structure Type --</option>
				    {structureTypes.map((s, i) => (
				      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
				    ))}
				  </select>
                  {errors.structureTypeFk && <span className="error-msg">{errors.structureTypeFk}</span>}
                </div>
                <div className="form-field">
                  <label>Item Code</label>
                  <input
                    type="text"
                    value={formData.itemCode}
                    onChange={(e) =>
                      setFormData({ ...formData, itemCode: e.target.value })
                    }
                  />
                  {errors.itemCode && <span className="error-msg">{errors.itemCode}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label>Item Name</label>
                  <input
                    type="text"
                    value={formData.itemName}
                    onChange={(e) =>
                      setFormData({ ...formData, itemName: e.target.value })
                    }
                  />
                  {errors.itemName && <span className="error-msg">{errors.itemName}</span>}
                </div>
              </div>
              {errors.general && <div className="error-msg">{errors.general}</div>}
              <div className={styles.modalActions}>
                <button className={styles.saveBtn} onClick={handleAdd} disabled={saving}>
                  {saving ? "Saving..." : "ADD"}
                </button>
                <button className={styles.cancelBtn} onClick={() => setShowModal(false)}>
                  CANCEL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= UPDATE MODAL ================= */}
      {showUpdateModal && editItem && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>Update Inspection Item</span>
              <FaTimes className={styles.close} onClick={() => setShowUpdateModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">
                <div className="form-field">
                  <label>Structure Type</label>
				  <select
				    value={updateData.structureTypeFk}
				    onChange={(e) =>
				      setUpdateData({ ...updateData, structureTypeFk: e.target.value })
				    }
				  >
				    <option value="">-- Select Structure Type --</option>
				    {structureTypes.map((s, i) => (
				      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
				    ))}
				  </select>
                  {updateErrors.structureTypeFk && <span className="error-msg">{updateErrors.structureTypeFk}</span>}
                </div>
                <div className="form-field">
                  <label>Item Code</label>
                  <input
                    type="text"
                    value={updateData.itemCode}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, itemCode: e.target.value })
                    }
                  />
                  {updateErrors.itemCode && <span className="error-msg">{updateErrors.itemCode}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label>Item Name</label>
                  <input
                    type="text"
                    value={updateData.itemName}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, itemName: e.target.value })
                    }
                  />
                  {updateErrors.itemName && <span className="error-msg">{updateErrors.itemName}</span>}
                </div>
              </div>
              {updateErrors.general && <div className="error-msg">{updateErrors.general}</div>}
              <div className={styles.modalActions}>
                <button className={styles.saveBtn} onClick={handleUpdate} disabled={saving}>
                  {saving ? "Updating..." : "UPDATE"}
                </button>
                <button className={styles.cancelBtn} onClick={() => setShowUpdateModal(false)}>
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