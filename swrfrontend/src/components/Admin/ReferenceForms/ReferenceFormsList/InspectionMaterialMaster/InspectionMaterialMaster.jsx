// InspectionMaterialMaster.jsx

import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import styles from "./InspectionMaterialMaster.module.css";

export default function InspectionMaterialMaster() {
  const [materials, setMaterials] = useState([
    {
      materialCode: "SS-01",
      materialName: "Sub Soil",
      uom: "CuM",
      documents: 3,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Material Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Images",
          mandatory: false,
          checklist: false,
        },
        {
          id: "03",
          document: "Delivery Receipt",
          mandatory: true,
          checklist: true,
        },
      ],
    },
    {
      materialCode: "MS-02",
      materialName: "Sand",
      uom: "Cum",
      documents: 2,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Material Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Test Certificate",
          mandatory: true,
          checklist: true,
        },
      ],
    },
    {
      materialCode: "CC-03",
      materialName: "Cement Concrete",
      uom: "Cum",
      documents: 2,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Delivery Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Cube Test Report",
          mandatory: true,
          checklist: true,
        },
      ],
    },
  ]);

  const [showEditPopup, setShowEditPopup] = useState(false);

  const [editMaterial, setEditMaterial] = useState({
    materialCode: "",
    materialName: "",
    uom: "",
    documentList: [],
  });

  /* =========================================================
     EXPAND / COLLAPSE MATERIAL ROW
  ========================================================= */

  const handleRowClick = (index) => {
    setMaterials((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              expanded: !item.expanded,
            }
          : {
              ...item,
              expanded: false,
            }
      )
    );
  };

  /* =========================================================
     EDIT POPUP
  ========================================================= */

  const handleEdit = (e, material) => {
    e.stopPropagation();

    setEditMaterial({
      materialCode: material.materialCode,
      materialName: material.materialName,
      uom: material.uom,
      documentList: material.documentList.map((doc) => ({
        ...doc,
      })),
    });

    setShowEditPopup(true);
  };

  /* =========================================================
     EDIT MAIN MATERIAL FIELD
  ========================================================= */

  const handleMaterialChange = (e) => {
    const { name, value } = e.target;

    setEditMaterial((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     EDIT DOCUMENT FIELD
  ========================================================= */

  const handleDocumentChange = (index, field, value) => {
    setEditMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList.map((doc, i) =>
        i === index
          ? {
              ...doc,
              [field]: value,
            }
          : doc
      ),
    }));
  };

  /* =========================================================
     ADD DOCUMENT INSIDE EDIT POPUP
  ========================================================= */

  const handleAddDocument = () => {
    const nextId = String(
      editMaterial.documentList.length + 1
    ).padStart(2, "0");

    setEditMaterial((prev) => ({
      ...prev,
      documentList: [
        ...prev.documentList,
        {
          id: nextId,
          document: "",
          mandatory: false,
          checklist: false,
        },
      ],
    }));
  };

  /* =========================================================
     REMOVE DOCUMENT
  ========================================================= */

  const handleRemoveDocument = (index) => {
    setEditMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList
        .filter((_, i) => i !== index)
        .map((doc, i) => ({
          ...doc,
          id: String(i + 1).padStart(2, "0"),
        })),
    }));
  };

  /* =========================================================
     SAVE MATERIAL
  ========================================================= */

  const handleSaveMaterial = () => {
    setMaterials((prev) =>
      prev.map((material) =>
        material.materialCode === editMaterial.materialCode
          ? {
              ...material,
              materialName: editMaterial.materialName,
              uom: editMaterial.uom,
              documents: editMaterial.documentList.length,
              documentList: editMaterial.documentList,
            }
          : material
      )
    );

    setShowEditPopup(false);
  };

  /* =========================================================
     CLOSE POPUP
  ========================================================= */

  const handleClosePopup = () => {
    setShowEditPopup(false);
  };

  return (
    <div className={styles.container}>

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <div className={styles.pageHeader}>
        <h2>Inspection Material Master</h2>
      </div>

      {/* =====================================================
          MAIN TABLE
      ===================================================== */}

      <div className={styles.tableWrapper}>

        <table className={styles.materialTable}>

          <thead>
            <tr>
              <th>Material Code</th>
              <th>Material Name</th>
              <th>Unit of Measurement</th>
              <th>Documents</th>
              <th>Edit</th>
            </tr>
          </thead>

          <tbody>

            {materials.map((material, index) => (
              <React.Fragment key={material.materialCode}>

                {/* ================= MAIN ROW ================= */}

                <tr
                  className={`${styles.materialRow} ${
                    material.expanded
                      ? styles.expandedRow
                      : ""
                  }`}
                  onClick={() => handleRowClick(index)}
                >

                  <td>
                    {material.materialCode}
                  </td>

                  <td>
                    {material.materialName}
                  </td>

                  <td>
                    {material.uom}
                  </td>

                  <td>
                    {material.documents}
                  </td>

                  <td
                    onClick={(e) =>
                      e.stopPropagation()
                    }
                  >
                    <button
                      type="button"
                      className={styles.editBtn}
                      onClick={(e) =>
                        handleEdit(e, material)
                      }
                    >
                      Edit
                    </button>
                  </td>

                </tr>

                {/* ================= EXPANDED ROW ================= */}

                {material.expanded && (
                  <tr className={styles.subRowContainer}>

                    <td
                      colSpan="5"
                      className={styles.subRowCell}
                    >

                      <div
                        className={styles.subTableWrapper}
                      >

                        <table
                          className={styles.documentTable}
                        >

                          <thead>
                            <tr>
                              <th>Document ID</th>
                              <th>Document</th>
                              <th>Mandatory</th>
                              <th>Checklist</th>
                            </tr>
                          </thead>

                          <tbody>

                            {material.documentList.map(
                              (document) => (
                                <tr key={document.id}>

                                  <td>
                                    {document.id}
                                  </td>

                                  <td>
                                    {document.document}
                                  </td>

                                  <td>
                                    {document.mandatory
                                      ? "Yes"
                                      : "No"}
                                  </td>

                                  <td>
                                    {document.checklist
                                      ? "Yes"
                                      : "No"}
                                  </td>

                                </tr>
                              )
                            )}

                          </tbody>

                        </table>

                      </div>

                    </td>

                  </tr>
                )}

              </React.Fragment>
            ))}

          </tbody>

        </table>

      </div>

      {/* =====================================================
          EDIT POPUP
      ===================================================== */}

      {showEditPopup && (

        <div
          className={styles.modalOverlay}
          onClick={handleClosePopup}
        >

          <div
            className={styles.editModal}
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* ================= MODAL HEADER ================= */}

            <div className={styles.modalHeader}>

              <h3>
                Edit Inspection Material
              </h3>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={handleClosePopup}
              >
                ×
              </button>

            </div>

            {/* ================= MAIN FIELDS ================= */}

            <div className={styles.materialFields}>

              <div className={styles.fieldGroup}>

                <label>
                  Material Code
                </label>

                <input
                  type="text"
                  name="materialCode"
                  value={editMaterial.materialCode}
                  onChange={handleMaterialChange}
                  disabled
                />

              </div>

              <div className={styles.fieldGroup}>

                <label>
                  Material Name
                </label>

                <input
                  type="text"
                  name="materialName"
                  value={editMaterial.materialName}
                  onChange={handleMaterialChange}
                />

              </div>

              <div className={styles.fieldGroup}>

                <label>
                  UOM
                </label>

                <input
                  type="text"
                  name="uom"
                  value={editMaterial.uom}
                  onChange={handleMaterialChange}
                />

              </div>

            </div>

            {/* ================= DOCUMENT TABLE ================= */}

            <div className={styles.popupTableSection}>

              <div className={styles.popupTableHeader}>

                <h4>
                  Documents
                </h4>

                <button
                  type="button"
                  className={styles.addDocumentBtn}
                  onClick={handleAddDocument}
                >
                  + Add Document
                </button>

              </div>

              <div
                className={styles.popupTableWrapper}
              >

                <table
                  className={styles.popupDocumentTable}
                >

                  <thead>
                    <tr>

                      <th>
                        Document ID
                      </th>

                      <th>
                        Document
                      </th>

                      <th>
                        Mandatory
                      </th>

                      <th>
                        Checklist
                      </th>

                      <th>
                        Action
                      </th>

                    </tr>
                  </thead>

                  <tbody>

                    {editMaterial.documentList.map(
                      (document, index) => (

                        <tr key={index}>

                          <td>
                            {document.id}
                          </td>

                          <td>

                            <input
                              type="text"
                              value={document.document}
                              onChange={(e) =>
                                handleDocumentChange(
                                  index,
                                  "document",
                                  e.target.value
                                )
                              }
                              placeholder="Document name"
                            />

                          </td>

                          <td>

                            <label
                              className={
                                styles.checkboxWrapper
                              }
                            >

                              <input
                                type="checkbox"
                                checked={
                                  document.mandatory
                                }
                                onChange={(e) =>
                                  handleDocumentChange(
                                    index,
                                    "mandatory",
                                    e.target.checked
                                  )
                                }
                              />

                              <span>
                                Mandatory
                              </span>

                            </label>

                          </td>

                          <td>

                            <label
                              className={
                                styles.checkboxWrapper
                              }
                            >

                              <input
                                type="checkbox"
                                checked={
                                  document.checklist
                                }
                                onChange={(e) =>
                                  handleDocumentChange(
                                    index,
                                    "checklist",
                                    e.target.checked
                                  )
                                }
                              />

                              <span>
                                Checklist
                              </span>

                            </label>

                          </td>

                          <td>

                            <button
                              type="button"
                              className={
                                styles.removeBtn
                              }
                              onClick={() =>
                                handleRemoveDocument(
                                  index
                                )
                              }
                            >
                              Remove
                            </button>

                          </td>

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

            </div>

            {/* ================= MODAL ACTIONS ================= */}

            <div className={styles.modalActions}>

              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={handleClosePopup}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalSaveBtn}
                onClick={handleSaveMaterial}
              >
                Save
              </button>

            </div>

          </div>

        </div>

      )}

      <Outlet />

    </div>
  );
}