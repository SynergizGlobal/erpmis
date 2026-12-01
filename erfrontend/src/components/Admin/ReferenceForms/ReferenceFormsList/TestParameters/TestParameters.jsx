import React, { useState, useEffect, useCallback } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";
import Swal from "sweetalert2";
import styles from './TestParameters.module.css';
import { API_BASE_URL } from "../../../../../config";

const API_BASE   = `${API_BASE_URL}/api/inspection/test-parameters`;
const ITEMS_BASE = `${API_BASE_URL}/api/inspection-items`;
const STRUCTURE_BASE = `${API_BASE_URL}/api/inspection/sub-categories`;

const emptyForm = {
  structureTypeFk:     "",
  itemIdFk:            "",
  categoryIdFk:        "",
  itemSubCategoryIdFk: "",
  testDescription:     "",
  acceptanceCriteria:  "",
  unitOfMeasure:       "",
  frequency:           "",
};

export default function TestParameters() {

  const [data,             setData]             = useState([]);
  const [loading,          setLoading]          = useState(false);
  const [saving,           setSaving]           = useState(false);
  const [structureTypes,   setStructureTypes]   = useState([]);
  const [filteredItems,    setFilteredItems]    = useState([]);
  const [filteredItemsUpd, setFilteredItemsUpd] = useState([]);
  const [categories,       setCategories]       = useState([]);
  const [subCats,          setSubCats]          = useState([]);
  const [subCatsUpd,       setSubCatsUpd]       = useState([]);
  const [showModal,        setShowModal]        = useState(false);
  const [showUpdateModal,  setShowUpdateModal]  = useState(false);
  const [formData,         setFormData]         = useState(emptyForm);
  const [updateData,       setUpdateData]       = useState(emptyForm);
  const [errors,           setErrors]           = useState({});
  const [updateErrors,     setUpdateErrors]     = useState({});
  const [editItem,         setEditItem]         = useState(null);
  const [search,           setSearch]           = useState("");

  /* ================================================================
     HELPERS
  ================================================================ */

  const resolveNames = (itemIdFk, categoryIdFk, subCatIdFk, subCatList, itemList) => ({
    itemName:        itemList.find(i => i.itemId === Number(itemIdFk))?.itemName || "",
    categoryName:    categories.find(c => c.inspCategoryId === Number(categoryIdFk))?.category || "",
    subCategoryName: subCatList.find(s => s.inspSubCategoryId === Number(subCatIdFk))?.subCategory || "",
  });

  const mapRecord = (r) => ({
    id:                 r.inspTestParameterId,
    itemIdFk:           r.itemIdFk,
    categoryIdFk:       r.categoryIdFk,
    subCatIdFk:         r.itemSubCategoryIdFk,
    structureTypeFk:    r.structureTypeFk    || "",
    itemName:           r.itemName           || "",
    categoryName:       r.categoryName       || "",
    subCategoryName:    r.subCategoryName    || "",
    testDescription:    r.testDescription    || "",
    acceptanceCriteria: r.acceptanceCriteria || "",
    unitOfMeasure:      r.unitOfMeasure      || "",
    frequency:          r.frequency          || "",
  });

  /* ================================================================
     FETCH ALL
  ================================================================ */

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch(API_BASE);
      if (!res.ok) throw new Error("Failed to fetch test parameters");
      const json = await res.json();
      setData(json.map(mapRecord));
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  /* ================================================================
     FETCH LOOKUPS
  ================================================================ */

  const fetchLookups = useCallback(async () => {
    try {
      const [structRes, catRes] = await Promise.all([
        fetch(`${ITEMS_BASE}/get-structureTypeFk`),
        fetch(`${API_BASE}/lookup/categories`),
      ]);
      setStructureTypes(await structRes.json());
      setCategories(await catRes.json());
    } catch {
      Swal.fire("Error", "Failed to load dropdown options", "error");
    }
  }, []);

  const fetchSubCats = useCallback(async (itemId, categoryId, forUpdate = false) => {
    if (!itemId || !categoryId) {
      forUpdate ? setSubCatsUpd([]) : setSubCats([]);
      return;
    }
    try {
      const res  = await fetch(`${API_BASE}/lookup/sub-categories?itemId=${itemId}&categoryId=${categoryId}`);
      const json = await res.json();
      forUpdate ? setSubCatsUpd(json) : setSubCats(json);
    } catch {
      forUpdate ? setSubCatsUpd([]) : setSubCats([]);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    fetchLookups();
  }, [fetchAll, fetchLookups]);

  /* ================================================================
     VALIDATION
  ================================================================ */

  const validate = (values) => {
    const obj = {};
    if (!values.structureTypeFk)     obj.structureTypeFk     = "Structure Type is required";
    if (!values.itemIdFk)            obj.itemIdFk            = "Item is required";
    if (!values.categoryIdFk)        obj.categoryIdFk        = "Category is required";
    if (!values.itemSubCategoryIdFk) obj.itemSubCategoryIdFk = "Sub-Category is required";
    if (!values.testDescription?.trim())
      obj.testDescription = "Test Description is required";
    if (values.testDescription?.length > 200)
      obj.testDescription = "Test Description must be <= 200 characters";
    if (values.acceptanceCriteria?.length > 200)
      obj.acceptanceCriteria = "Acceptance Criteria must be <= 200 characters";
    if (values.unitOfMeasure?.length > 20)
      obj.unitOfMeasure = "Unit of Measure must be <= 20 characters";
    if (values.frequency?.length > 200)
      obj.frequency = "Frequency must be <= 200 characters";
    return obj;
  };

  /* ================================================================
     ADD
  ================================================================ */

  const handleAdd = async () => {
    const validation = validate(formData);
    if (Object.keys(validation).length > 0) { setErrors(validation); return; }

    setSaving(true);
    try {
      const res = await fetch(API_BASE, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemIdFk:            Number(formData.itemIdFk),
          categoryIdFk:        Number(formData.categoryIdFk),
          itemSubCategoryIdFk: Number(formData.itemSubCategoryIdFk),
          testDescription:     formData.testDescription.trim(),
          acceptanceCriteria:  formData.acceptanceCriteria.trim(),
          unitOfMeasure:       formData.unitOfMeasure.trim(),
          frequency:           formData.frequency.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) { setErrors({ testDescription: json.error || "Failed to add" }); return; }

      const { itemName, categoryName, subCategoryName } = resolveNames(
        formData.itemIdFk, formData.categoryIdFk,
        formData.itemSubCategoryIdFk, subCats, filteredItems
      );

      setData(prev => [{
        id:                 json.inspTestParameterId,
        itemIdFk:           json.itemIdFk,
        categoryIdFk:       json.categoryIdFk,
        subCatIdFk:         json.itemSubCategoryIdFk,
        structureTypeFk:    formData.structureTypeFk,
        itemName, categoryName, subCategoryName,
        testDescription:    json.testDescription    || "",
        acceptanceCriteria: json.acceptanceCriteria || "",
        unitOfMeasure:      json.unitOfMeasure      || "",
        frequency:          json.frequency          || "",
      }, ...prev]);

      setShowModal(false);
      setFormData(emptyForm);
      setFilteredItems([]);
      setSubCats([]);
      setErrors({});
      Swal.fire("Success", "Test Parameter Added Successfully", "success");

    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  /* ================================================================
     EDIT
  ================================================================ */

  const handleEdit = (record) => {
    setEditItem(record);
    setUpdateData({
      structureTypeFk:     record.structureTypeFk || "",
      itemIdFk:            record.itemIdFk,
      categoryIdFk:        record.categoryIdFk,
      itemSubCategoryIdFk: record.subCatIdFk,
      testDescription:     record.testDescription,
      acceptanceCriteria:  record.acceptanceCriteria,
      unitOfMeasure:       record.unitOfMeasure,
      frequency:           record.frequency,
    });
    setUpdateErrors({});

    if (record.structureTypeFk) {
     fetch(`${STRUCTURE_BASE}/items-by-structure?structureType=${record.structureTypeFk}`)
        .then(r => r.json())
        .then(json => setFilteredItemsUpd(json))
        .catch(() => setFilteredItemsUpd([]));
    } else {
      setFilteredItemsUpd([]);
    }

    fetchSubCats(record.itemIdFk, record.categoryIdFk, true);
    setShowUpdateModal(true);
  };

  /* ================================================================
     UPDATE
  ================================================================ */

  const handleUpdate = async () => {
    const validation = validate(updateData);
    if (Object.keys(validation).length > 0) { setUpdateErrors(validation); return; }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/${editItem.id}`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemIdFk:            Number(updateData.itemIdFk),
          categoryIdFk:        Number(updateData.categoryIdFk),
          itemSubCategoryIdFk: Number(updateData.itemSubCategoryIdFk),
          testDescription:     updateData.testDescription.trim(),
          acceptanceCriteria:  updateData.acceptanceCriteria.trim(),
          unitOfMeasure:       updateData.unitOfMeasure.trim(),
          frequency:           updateData.frequency.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) { setUpdateErrors({ testDescription: json.error || "Failed to update" }); return; }

      const { itemName, categoryName, subCategoryName } = resolveNames(
        updateData.itemIdFk, updateData.categoryIdFk,
        updateData.itemSubCategoryIdFk, subCatsUpd, filteredItemsUpd
      );

      setData(prev => prev.map(d => d.id === editItem.id ? {
        id:                 json.inspTestParameterId,
        itemIdFk:           json.itemIdFk,
        categoryIdFk:       json.categoryIdFk,
        subCatIdFk:         json.itemSubCategoryIdFk,
        structureTypeFk:    updateData.structureTypeFk,
        itemName, categoryName, subCategoryName,
        testDescription:    json.testDescription    || "",
        acceptanceCriteria: json.acceptanceCriteria || "",
        unitOfMeasure:      json.unitOfMeasure      || "",
        frequency:          json.frequency          || "",
      } : d));

      setShowUpdateModal(false);
      setEditItem(null);
      setFilteredItemsUpd([]);
      setSubCatsUpd([]);
      setUpdateErrors({});
      Swal.fire("Updated", "Test Parameter Updated Successfully", "success");

    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  /* ================================================================
     DELETE
  ================================================================ */

  const handleDelete = async (record) => {
    const result = await Swal.fire({
      title: "Are you sure?", text: "You want to delete this test parameter?",
      icon: "warning", showCancelButton: true,
      confirmButtonColor: "#d33", confirmButtonText: "Delete",
    });
    if (!result.isConfirmed) return;

    try {
      const res  = await fetch(`${API_BASE}/${record.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        res.status === 409
          ? Swal.fire({ title: "Cannot Delete", text: json.error, icon: "warning", confirmButtonColor: "#d33" })
          : Swal.fire("Error", json.error || "Failed to delete", "error");
        return;
      }
      setData(prev => prev.filter(d => d.id !== record.id));
      Swal.fire("Deleted", "Test Parameter Deleted", "success");
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  };

  /* ================================================================
     CASCADE HANDLERS — ADD MODAL
  ================================================================ */

  const onAddStructureChange = (e) => {
    const val = e.target.value;
    setFormData(p => ({ ...p, structureTypeFk: val, itemIdFk: "", categoryIdFk: "", itemSubCategoryIdFk: "" }));
    setFilteredItems([]);
    setSubCats([]);
    setErrors(p => ({ ...p, structureTypeFk: "" }));
    if (val) {
         fetch(`${STRUCTURE_BASE}/items-by-structure?structureType=${val}`)
        .then(r => r.json()).then(json => setFilteredItems(json)).catch(() => setFilteredItems([]));
    }
  };

  const onAddItemChange = (e) => {
    const itemIdFk = e.target.value;
    setFormData(p => ({ ...p, itemIdFk, categoryIdFk: "", itemSubCategoryIdFk: "" }));
    setSubCats([]);
    setErrors(p => ({ ...p, itemIdFk: "" }));
  };

  const onAddCategoryChange = (e) => {
    const categoryIdFk = e.target.value;
    setFormData(p => ({ ...p, categoryIdFk, itemSubCategoryIdFk: "" }));
    setSubCats([]);
    setErrors(p => ({ ...p, categoryIdFk: "" }));
    if (formData.itemIdFk && categoryIdFk) fetchSubCats(formData.itemIdFk, categoryIdFk);
  };

  /* ================================================================
     CASCADE HANDLERS — UPDATE MODAL
  ================================================================ */

  const onUpdStructureChange = (e) => {
    const val = e.target.value;
    setUpdateData(p => ({ ...p, structureTypeFk: val, itemIdFk: "", categoryIdFk: "", itemSubCategoryIdFk: "" }));
    setFilteredItemsUpd([]);
    setSubCatsUpd([]);
    setUpdateErrors(p => ({ ...p, structureTypeFk: "" }));
    if (val) {
         fetch(`${STRUCTURE_BASE}/items-by-structure?structureType=${val}`)
        .then(r => r.json()).then(json => setFilteredItemsUpd(json)).catch(() => setFilteredItemsUpd([]));
    }
  };

  const onUpdItemChange = (e) => {
    const itemIdFk = e.target.value;
    setUpdateData(p => ({ ...p, itemIdFk, categoryIdFk: "", itemSubCategoryIdFk: "" }));
    setSubCatsUpd([]);
    setUpdateErrors(p => ({ ...p, itemIdFk: "" }));
  };

  const onUpdCategoryChange = (e) => {
    const categoryIdFk = e.target.value;
    setUpdateData(p => ({ ...p, categoryIdFk, itemSubCategoryIdFk: "" }));
    setSubCatsUpd([]);
    setUpdateErrors(p => ({ ...p, categoryIdFk: "" }));
    if (updateData.itemIdFk && categoryIdFk) fetchSubCats(updateData.itemIdFk, categoryIdFk, true);
  };

  /* ================================================================
     FILTER
  ================================================================ */

  const filteredData = data.filter(item =>
    Object.values(item).join(" ").toLowerCase().includes(search.toLowerCase())
  );

  /* ================================================================
     RENDER
  ================================================================ */

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align">Test Parameters</h2>
        </div>

        <div className="innerPage">

          {/* TOP ACTIONS */}
          <div className={styles.topActions}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setErrors({});
                setFormData(emptyForm);
                setFilteredItems([]);
                setSubCats([]);
                setShowModal(true);
              }}
            >
              <FaPlusCircle /> &nbsp; Add Test Parameter
            </button>
          </div>

          {/* SEARCH */}
          <div className={styles.searchBox}>
            <input
              type="text"
              placeholder="Search test parameters..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <span className={styles.clear} onClick={() => setSearch("")}><FaTimes /></span>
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
                    <th>Structure Type</th>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Sub-Category</th>
                    <th>Test Description</th>
                    <th>Acceptance Criteria</th>
                    <th>Unit of Measure</th>
                    <th>Frequency</th>
                    <th className={styles.actionCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.length > 0 ? (
                    filteredData.map(item => (
                      <tr key={item.id}>
                        <td>{item.structureTypeFk || "-"}</td>
                        <td>{item.itemName}</td>
                        <td>{item.categoryName}</td>
                        <td>{item.subCategoryName}</td>
                        <td>{item.testDescription}</td>
                        <td>{item.acceptanceCriteria}</td>
                        <td>{item.unitOfMeasure}</td>
                        <td>{item.frequency}</td>
                        <td className={styles.actionCol}>
                          <div className={styles.actionButtons}>
                            <button className={styles.editBtn} onClick={() => handleEdit(item)}><FaEdit /></button>
                            <button className={styles.deleteBtn} onClick={() => handleDelete(item)}><FaTrash /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="center-align p-20">No records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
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
              <span>Add Test Parameter</span>
              <FaTimes className={styles.close} onClick={() => setShowModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">

                {/* Structure Type */}
                <div className="form-field">
                  <label>Structure Type</label>
                  <select value={formData.structureTypeFk} onChange={onAddStructureChange}>
                    <option value="">-- Select Structure Type --</option>
                    {structureTypes.map((s, i) => (
                      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
                    ))}
                  </select>
                  {errors.structureTypeFk && <span className="error-msg">{errors.structureTypeFk}</span>}
                </div>

                {/* Item */}
                <div className="form-field">
                  <label>Item</label>
                  <select value={formData.itemIdFk} disabled={!filteredItems.length} onChange={onAddItemChange}>
                    <option value="">
                      {filteredItems.length ? "-- Select Item --" : "Select Structure Type first"}
                    </option>
                    {filteredItems.map(i => (
                      <option key={i.itemId} value={i.itemId}>{i.itemName}</option>
                    ))}
                  </select>
                  {errors.itemIdFk && <span className="error-msg">{errors.itemIdFk}</span>}
                </div>

                {/* Category */}
                <div className="form-field">
                  <label>Category</label>
                  <select value={formData.categoryIdFk} onChange={onAddCategoryChange}>
                    <option value="">-- Select Category --</option>
                    {categories.map(c => (
                      <option key={c.inspCategoryId} value={c.inspCategoryId}>{c.category}</option>
                    ))}
                  </select>
                  {errors.categoryIdFk && <span className="error-msg">{errors.categoryIdFk}</span>}
                </div>

                {/* Sub-Category */}
                <div className="form-field">
                  <label>Sub-Category</label>
                  <select
                    value={formData.itemSubCategoryIdFk}
                    disabled={!subCats.length}
                    onChange={e => {
                      setFormData(p => ({ ...p, itemSubCategoryIdFk: e.target.value }));
                      setErrors(p => ({ ...p, itemSubCategoryIdFk: "" }));
                    }}
                  >
                    <option value="">
                      {subCats.length ? "-- Select Sub-Category --" : "Select Item & Category first"}
                    </option>
                    {subCats.map(s => (
                      <option key={s.inspSubCategoryId} value={s.inspSubCategoryId}>{s.subCategory}</option>
                    ))}
                  </select>
                  {errors.itemSubCategoryIdFk && <span className="error-msg">{errors.itemSubCategoryIdFk}</span>}
                </div>

                <div className="form-field">
                  <label>Test Description</label>
                  <input type="text" maxLength={200} value={formData.testDescription}
                    onChange={e => { setFormData(p => ({ ...p, testDescription: e.target.value })); setErrors(p => ({ ...p, testDescription: "" })); }} />
                  {errors.testDescription && <span className="error-msg">{errors.testDescription}</span>}
                </div>

                <div className="form-field">
                  <label>Acceptance Criteria</label>
                  <input type="text" maxLength={200} value={formData.acceptanceCriteria}
                    onChange={e => { setFormData(p => ({ ...p, acceptanceCriteria: e.target.value })); setErrors(p => ({ ...p, acceptanceCriteria: "" })); }} />
                  {errors.acceptanceCriteria && <span className="error-msg">{errors.acceptanceCriteria}</span>}
                </div>

                <div className="form-field">
                  <label>Unit Of Measure</label>
                  <input type="text" maxLength={20} value={formData.unitOfMeasure}
                    onChange={e => { setFormData(p => ({ ...p, unitOfMeasure: e.target.value })); setErrors(p => ({ ...p, unitOfMeasure: "" })); }} />
                  {errors.unitOfMeasure && <span className="error-msg">{errors.unitOfMeasure}</span>}
                </div>

                <div className="form-field">
                  <label>Frequency</label>
                  <input type="text" maxLength={200} value={formData.frequency}
                    onChange={e => { setFormData(p => ({ ...p, frequency: e.target.value })); setErrors(p => ({ ...p, frequency: "" })); }} />
                  {errors.frequency && <span className="error-msg">{errors.frequency}</span>}
                </div>

              </div>
              <div className={styles.modalActions}>
                <button className={styles.saveBtn} onClick={handleAdd} disabled={saving}>
                  {saving ? "Saving..." : "ADD"}
                </button>
                <button className={styles.cancelBtn} onClick={() => setShowModal(false)}>CANCEL</button>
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
              <span>Update Test Parameter</span>
              <FaTimes className={styles.close} onClick={() => setShowUpdateModal(false)} />
            </div>
            <div className={styles.modalBody}>
              <div className="form-row">

                {/* Structure Type */}
                <div className="form-field">
                  <label>Structure Type</label>
                  <select value={updateData.structureTypeFk} onChange={onUpdStructureChange}>
                    <option value="">-- Select Structure Type --</option>
                    {structureTypes.map((s, i) => (
                      <option key={i} value={s.structureTypeFk}>{s.structureTypeFk}</option>
                    ))}
                  </select>
                  {updateErrors.structureTypeFk && <span className="error-msg">{updateErrors.structureTypeFk}</span>}
                </div>

                {/* Item */}
                <div className="form-field">
                  <label>Item</label>
                  <select value={updateData.itemIdFk} disabled={!filteredItemsUpd.length} onChange={onUpdItemChange}>
                    <option value="">
                      {filteredItemsUpd.length ? "-- Select Item --" : "Select Structure Type first"}
                    </option>
                    {filteredItemsUpd.map(i => (
                      <option key={i.itemId} value={i.itemId}>{i.itemName}</option>
                    ))}
                  </select>
                  {updateErrors.itemIdFk && <span className="error-msg">{updateErrors.itemIdFk}</span>}
                </div>

                {/* Category */}
                <div className="form-field">
                  <label>Category</label>
                  <select value={updateData.categoryIdFk} onChange={onUpdCategoryChange}>
                    <option value="">-- Select Category --</option>
                    {categories.map(c => (
                      <option key={c.inspCategoryId} value={c.inspCategoryId}>{c.category}</option>
                    ))}
                  </select>
                  {updateErrors.categoryIdFk && <span className="error-msg">{updateErrors.categoryIdFk}</span>}
                </div>

                {/* Sub-Category */}
                <div className="form-field">
                  <label>Sub-Category</label>
                  <select
                    value={updateData.itemSubCategoryIdFk}
                    disabled={!subCatsUpd.length}
                    onChange={e => {
                      setUpdateData(p => ({ ...p, itemSubCategoryIdFk: e.target.value }));
                      setUpdateErrors(p => ({ ...p, itemSubCategoryIdFk: "" }));
                    }}
                  >
                    <option value="">
                      {subCatsUpd.length ? "-- Select Sub-Category --" : "Select Item & Category first"}
                    </option>
                    {subCatsUpd.map(s => (
                      <option key={s.inspSubCategoryId} value={s.inspSubCategoryId}>{s.subCategory}</option>
                    ))}
                  </select>
                  {updateErrors.itemSubCategoryIdFk && <span className="error-msg">{updateErrors.itemSubCategoryIdFk}</span>}
                </div>

                <div className="form-field">
                  <label>Test Description</label>
                  <input type="text" maxLength={200} value={updateData.testDescription}
                    onChange={e => { setUpdateData(p => ({ ...p, testDescription: e.target.value })); setUpdateErrors(p => ({ ...p, testDescription: "" })); }} />
                  {updateErrors.testDescription && <span className="error-msg">{updateErrors.testDescription}</span>}
                </div>

                <div className="form-field">
                  <label>Acceptance Criteria</label>
                  <input type="text" maxLength={200} value={updateData.acceptanceCriteria}
                    onChange={e => { setUpdateData(p => ({ ...p, acceptanceCriteria: e.target.value })); setUpdateErrors(p => ({ ...p, acceptanceCriteria: "" })); }} />
                  {updateErrors.acceptanceCriteria && <span className="error-msg">{updateErrors.acceptanceCriteria}</span>}
                </div>

                <div className="form-field">
                  <label>Unit Of Measure</label>
                  <input type="text" maxLength={20} value={updateData.unitOfMeasure}
                    onChange={e => { setUpdateData(p => ({ ...p, unitOfMeasure: e.target.value })); setUpdateErrors(p => ({ ...p, unitOfMeasure: "" })); }} />
                  {updateErrors.unitOfMeasure && <span className="error-msg">{updateErrors.unitOfMeasure}</span>}
                </div>

                <div className="form-field">
                  <label>Frequency</label>
                  <input type="text" maxLength={200} value={updateData.frequency}
                    onChange={e => { setUpdateData(p => ({ ...p, frequency: e.target.value })); setUpdateErrors(p => ({ ...p, frequency: "" })); }} />
                  {updateErrors.frequency && <span className="error-msg">{updateErrors.frequency}</span>}
                </div>

              </div>
              <div className={styles.modalActions}>
                <button className={styles.saveBtn} onClick={handleUpdate} disabled={saving}>
                  {saving ? "Updating..." : "UPDATE"}
                </button>
                <button className={styles.cancelBtn} onClick={() => setShowUpdateModal(false)}>CANCEL</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}