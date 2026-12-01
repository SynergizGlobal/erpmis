import React, { useState, useEffect, useCallback } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import axios from "axios";
import Swal from "sweetalert2";
import styles from './TestSubCategory.module.css';
import { API_BASE_URL } from "../../../../../config";

const API_BASE = `${API_BASE_URL}/api/inspection/sub-categories`;

export default function TestSubCategory() {

  const [data,             setData]             = useState([]);
  const [categories,       setCategories]       = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [search,           setSearch]           = useState("");
  const [showModal,        setShowModal]        = useState(false);
  const [showUpdateModal,  setShowUpdateModal]  = useState(false);
  const [saving,           setSaving]           = useState(false);
  const [structureTypes,   setStructureTypes]   = useState([]);
  const [filteredItems,    setFilteredItems]    = useState([]);    // Add modal
  const [filteredItemsUpd, setFilteredItemsUpd] = useState([]);   // Update modal
  const [errors,           setErrors]           = useState({});
  const [updateErrors,     setUpdateErrors]     = useState({});
  const [editIndex,        setEditIndex]        = useState(null);

  const emptyForm = { structureTypeFk: "", itemIdFk: "", categoryIdFk: "", subCategory: "" };

  const [formData,   setFormData]   = useState(emptyForm);
  const [updateData, setUpdateData] = useState({
    inspSubCategoryId: null,
    ...emptyForm
  });

  /* ==================== API Calls ==================== */

  const fetchSubCategories = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}`);
      setData(response.data);
    } catch (error) {
      Swal.fire("Error", "Failed to fetch sub-categories", "error");
      console.error(error);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}/categories`);
      setCategories(response.data);
    } catch (error) {
      Swal.fire("Error", "Failed to fetch categories", "error");
      console.error(error);
    }
  }, []);

  // Load all data on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchSubCategories(),
        fetchCategories(),
        // ✅ reuse existing InspectionItems endpoint for structure types
        axios.get(`${API_BASE_URL}/api/inspection-items/get-structureTypeFk`)
          .then(res => setStructureTypes(res.data))
          .catch(() => {}),
      ]);
      setLoading(false);
    };
    loadData();
  }, [fetchSubCategories, fetchCategories]);

  /* ==================== Cascade Handlers ==================== */

  const onStructureTypeChange = (e) => {
    const val = e.target.value;
    setFormData(p => ({ ...p, structureTypeFk: val, itemIdFk: "" }));
    setFilteredItems([]);
    if (val) {
    axios.get(`${API_BASE_URL}/api/inspection/sub-categories/items-by-structure?structureType=${val}`)
        .then(res => setFilteredItems(res.data))
        .catch(() => {});
    }
  };

  const onStructureTypeChangeUpd = (e) => {
    const val = e.target.value;
    setUpdateData(p => ({ ...p, structureTypeFk: val, itemIdFk: "" }));
    setFilteredItemsUpd([]);
    if (val) {
    axios.get(`${API_BASE_URL}/api/inspection/sub-categories/items-by-structure?structureType=${val}`)
        .then(res => setFilteredItemsUpd(res.data))
        .catch(() => {});
    }
  };

  /* ==================== Validation ==================== */

  const validate = (values, isUpdate = false) => {
    const err = {};
    if (!values.structureTypeFk) err.structureTypeFk = "Structure Type is required";
    if (!values.itemIdFk)        err.itemIdFk        = "Item is required";
    if (!values.categoryIdFk)    err.categoryIdFk    = "Category is required";
    if (!values.subCategory.trim()) err.subCategory  = "SubCategory is required";

    // Duplicate check (same item + category + subCategory)
    const duplicate = data.some((d, idx) => {
      if (isUpdate && idx === editIndex) return false;
      return (
        d.itemIdFk     === Number(values.itemIdFk) &&
        d.categoryIdFk === Number(values.categoryIdFk) &&
        d.subCategory.toLowerCase() === values.subCategory.trim().toLowerCase()
      );
    });
    if (duplicate) {
      err.subCategory = "This sub-category already exists for the chosen item and category";
    }
    return err;
  };

  /* ==================== Add ==================== */

  const handleAdd = async () => {
    const validation = validate(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        itemIdFk:     Number(formData.itemIdFk),
        categoryIdFk: Number(formData.categoryIdFk),
        subCategory:  formData.subCategory.trim(),
      };
      await axios.post(`${API_BASE}`, payload);
      await fetchSubCategories();
      Swal.fire("Success", "Sub-Category added successfully", "success");
      setShowModal(false);
      setFormData(emptyForm);
      setFilteredItems([]);
      setErrors({});
    } catch (error) {
      const msg = error.response?.data?.error || "Failed to add sub-category";
      Swal.fire("Error", msg, "error");
    } finally {
      setSaving(false);
    }
  };

  /* ==================== Edit (open modal) ==================== */

  const handleEdit = (item, index) => {
    setEditIndex(index);
    setUpdateData({
      inspSubCategoryId: item.inspSubCategoryId,
      structureTypeFk:   item.structureTypeFk || "",
      itemIdFk:          item.itemIdFk,
      categoryIdFk:      item.categoryIdFk,
      subCategory:       item.subCategory,
    });

    // Pre-load filtered items for the existing structure type
    if (item.structureTypeFk) {
      axios.get(`${API_BASE_URL}/api/inspection/sub-categories/items-by-structure?structureType=${item.structureTypeFk}`)
        .then(res => setFilteredItemsUpd(res.data))
        .catch(() => {});
    } else {
      setFilteredItemsUpd([]); // clear so dropdown shows "Select Structure Type first"
    }

    setUpdateErrors({});
    setShowUpdateModal(true);
  };

  /* ==================== Update ==================== */

  const handleUpdate = async () => {
    const validation = validate(updateData, true);
    if (Object.keys(validation).length > 0) {
      setUpdateErrors(validation);
      return;
    }
    setSaving(true);
    try {
      const { inspSubCategoryId, structureTypeFk, ...body } = updateData;
      const payload = {
        ...body,
        itemIdFk:     Number(body.itemIdFk),
        categoryIdFk: Number(body.categoryIdFk),
        subCategory:  body.subCategory.trim(),
      };
      await axios.put(`${API_BASE}/${inspSubCategoryId}`, payload);
      await fetchSubCategories();
      Swal.fire("Updated", "Sub-Category updated successfully", "success");
      setShowUpdateModal(false);
      setFilteredItemsUpd([]);
    } catch (error) {
      const msg = error.response?.data?.error || "Failed to update sub-category";
      Swal.fire("Error", msg, "error");
    } finally {
      setSaving(false);
    }
  };

  /* ==================== Delete ==================== */

  const handleDelete = async (id, index) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this sub-category?",
      icon: "warning",
      showCancelButton:   true,
      confirmButtonColor: "#d33",
      confirmButtonText:  "Delete",
    });
    if (!result.isConfirmed) return;

    try {
      await axios.delete(`${API_BASE}/${id}`);
      setData(prev => prev.filter((_, i) => i !== index));
      Swal.fire("Deleted", "Sub-Category deleted successfully", "success");
    } catch (error) {
      if (error.response?.status === 409) {
        Swal.fire({
          title: "Cannot Delete",
          text:  error.response.data.error,
          icon:  "warning",
          confirmButtonColor: "#d33",
        });
      } else {
        const msg = error.response?.data?.error || "Failed to delete sub-category";
        Swal.fire("Error", msg, "error");
      }
    }
  };

  /* ==================== Search / Filter ==================== */

  const filteredData = data.filter(item => {
    const s = search.toLowerCase();
    return (
	  (item.structureTypeFk || "").toLowerCase().includes(s) || 
      (item.itemName     || "").toLowerCase().includes(s) ||
      (item.categoryName || "").toLowerCase().includes(s) ||
      (item.subCategory  || "").toLowerCase().includes(s)
    );
  });

  /* ==================== Loading State ==================== */

  if (loading) {
    return (
      <div className={styles.container}>
        <div className="card">
          <div className="formHeading">
            <h2 className="center-align">Test Sub-Category</h2>
          </div>
          <div className="innerPage" style={{ textAlign: "center", padding: "2rem" }}>
            <p>Loading data...</p>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== JSX ==================== */

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Test Sub-Category</h2>
        </div>

        <div className="innerPage">

          {/* Top Actions */}
          <div className={styles.topActions}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setErrors({});
                setFormData(emptyForm);
                setFilteredItems([]);
                setShowModal(true);
              }}
            >
              <FaPlusCircle />&nbsp; Add Sub-Category Item
            </button>
          </div>

          {/* Search */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search sub-categories..."
              value={search}
              onChange={e => setSearch(e.target.value)}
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
                  <th>Item</th>
                  <th>Category</th>
                  <th>SubCategory</th>
                  <th className={styles.actionCol}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length > 0 ? (
                  filteredData.map((item, index) => (
                    <tr key={item.inspSubCategoryId}>
					  <td>{item.structureTypeFk || "-"}</td>
                      <td>{item.itemName}</td>
                      <td>{item.categoryName}</td>
                      <td>{item.subCategory}</td>
                      <td className={styles.actionCol}>
                        <div className={styles.actionButtons}>
                          <button
                            className={styles.editBtn}
                            onClick={() => handleEdit(item, index)}
                          >
                            <FaEdit />
                          </button>
                          <button
                            className={styles.deleteBtn}
                            onClick={() => handleDelete(item.inspSubCategoryId, index)}
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="center-align p-20">
                      No records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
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
              <span>Add Sub-Category Item</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>

              <div className="form-row">

                {/* Structure Type */}
                <div className="form-field">
                  <label>Structure Type</label>
                  <select value={formData.structureTypeFk} onChange={onStructureTypeChange}>
                    <option value="">-- Select Structure Type --</option>
                    {structureTypes.map((s, i) => (
                      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
                    ))}
                  </select>
                  {errors.structureTypeFk && (
                    <span className="error-msg">{errors.structureTypeFk}</span>
                  )}
                </div>

                {/* Item — cascades from Structure Type */}
                <div className="form-field">
                  <label>Item</label>
                  <select
                    value={formData.itemIdFk}
                    disabled={!filteredItems.length}
                    onChange={e => setFormData(p => ({ ...p, itemIdFk: e.target.value }))}
                  >
                    <option value="">
                      {filteredItems.length ? "-- Select Item --" : "Select Structure Type first"}
                    </option>
                    {filteredItems.map(it => (
                      <option key={it.itemId} value={it.itemId}>{it.itemName}</option>
                    ))}
                  </select>
                  {errors.itemIdFk && (
                    <span className="error-msg">{errors.itemIdFk}</span>
                  )}
                </div>

                {/* Category */}
                <div className="form-field">
                  <label>Category</label>
                  <select
                    value={formData.categoryIdFk}
                    onChange={e => setFormData(p => ({ ...p, categoryIdFk: e.target.value }))}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map(cat => (
                      <option key={cat.inspCategoryId} value={cat.inspCategoryId}>
                        {cat.category}
                      </option>
                    ))}
                  </select>
                  {errors.categoryIdFk && (
                    <span className="error-msg">{errors.categoryIdFk}</span>
                  )}
                </div>

              </div>

              <div className="form-row">
                {/* SubCategory */}
                <div className="form-field">
                  <label>SubCategory</label>
                  <input
                    type="text"
                    value={formData.subCategory}
                    onChange={e => setFormData(p => ({ ...p, subCategory: e.target.value }))}
                  />
                  {errors.subCategory && (
                    <span className="error-msg">{errors.subCategory}</span>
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
              <span>Update Sub-Category Item</span>
              <FaTimes className={styles.close} onClick={() => setShowUpdateModal(false)} />
            </div>
            <div className={styles.modalBody}>

              <div className="form-row">

                {/* Structure Type */}
                <div className="form-field">
                  <label>Structure Type</label>
                  <select value={updateData.structureTypeFk} onChange={onStructureTypeChangeUpd}>
                    <option value="">-- Select Structure Type --</option>
                    {structureTypes.map((s, i) => (
                      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
                    ))}
                  </select>
                  {updateErrors.structureTypeFk && (
                    <span className="error-msg">{updateErrors.structureTypeFk}</span>
                  )}
                </div>

                {/* Item — cascades from Structure Type */}
                <div className="form-field">
                  <label>Item</label>
                  <select
                    value={updateData.itemIdFk}
                    disabled={!filteredItemsUpd.length}
                    onChange={e => setUpdateData(p => ({ ...p, itemIdFk: e.target.value }))}
                  >
                    <option value="">
                      {filteredItemsUpd.length ? "-- Select Item --" : "Select Structure Type first"}
                    </option>
                    {filteredItemsUpd.map(it => (
                      <option key={it.itemId} value={it.itemId}>{it.itemName}</option>
                    ))}
                  </select>
                  {updateErrors.itemIdFk && (
                    <span className="error-msg">{updateErrors.itemIdFk}</span>
                  )}
                </div>

                {/* Category */}
                <div className="form-field">
                  <label>Category</label>
                  <select
                    value={updateData.categoryIdFk}
                    onChange={e => setUpdateData(p => ({ ...p, categoryIdFk: e.target.value }))}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map(cat => (
                      <option key={cat.inspCategoryId} value={cat.inspCategoryId}>
                        {cat.category}
                      </option>
                    ))}
                  </select>
                  {updateErrors.categoryIdFk && (
                    <span className="error-msg">{updateErrors.categoryIdFk}</span>
                  )}
                </div>

              </div>

              <div className="form-row">
                {/* SubCategory */}
                <div className="form-field">
                  <label>SubCategory</label>
                  <input
                    type="text"
                    value={updateData.subCategory}
                    onChange={e => setUpdateData(p => ({ ...p, subCategory: e.target.value }))}
                  />
                  {updateErrors.subCategory && (
                    <span className="error-msg">{updateErrors.subCategory}</span>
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