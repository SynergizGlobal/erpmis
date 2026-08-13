import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import styles from "./InspectionDocumentsMaster.module.css";

export default function InspectionDocumentsMaster() {

  const [documents, setDocuments] = useState([
    {
      id: "01",
      document: "Material Receipt"
    },
    {
      id: "02",
      document: "Images"
    },
    {
      id: "03",
      document: "Delivery Receipt"
    },
    {
      id: "04",
      document: "Manufacturer Certificate"
    }
  ]);

  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({
    document: ""
  });

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [newDocument, setNewDocument] = useState({
    document: ""
  });

  /* =========================
     EDIT
  ========================= */

  const handleEdit = (row) => {
    setEditingId(row.id);

    setEditData({
      document: row.document
    });
  };

  /* =========================
     EDIT CHANGE
  ========================= */

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =========================
     SAVE EDIT
  ========================= */

  const handleSaveEdit = (id) => {

    setDocuments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              document: editData.document
            }
          : item
      )
    );

    setEditingId(null);
  };

  /* =========================
     CANCEL EDIT
  ========================= */

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  /* =========================
     NEW DOCUMENT CHANGE
  ========================= */

  const handleNewDocumentChange = (e) => {
    const { name, value } = e.target;

    setNewDocument((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =========================
     ADD DOCUMENT
  ========================= */

  const handleAddDocument = (e) => {
    e.preventDefault();

    if (!newDocument.document.trim()) {
      alert("Please enter Document.");
      return;
    }

    const nextId =
      String(documents.length + 1).padStart(2, "0");

    const newRow = {
      id: nextId,
      document: newDocument.document
    };

    setDocuments((prev) => [
      ...prev,
      newRow
    ]);

    setNewDocument({
      document: ""
    });

    setShowAddPopup(false);
  };

  return (
    <div className={styles.container}>

      {/* ================= HEADER ================= */}

      <div className={styles.pageHeader}>
        <h2>Documents Master</h2>
      </div>

      {/* ================= TABLE ================= */}

      <div className={styles.tableWrapper}>

        <table className={styles.documentTable}>

          <thead>
            <tr>
              <th>Document ID</th>
              <th>Document</th>
              <th>Edit</th>
            </tr>
          </thead>

          <tbody>

            {documents.map((row) => (

              <tr key={row.id}>

                {/* DOCUMENT ID */}

                <td>
                  {row.id}
                </td>

                {/* DOCUMENT */}

                <td>

                  {editingId === row.id ? (

                    <input
                      type="text"
                      name="document"
                      value={editData.document}
                      onChange={handleEditChange}
                      className={styles.editInput}
                    />

                  ) : (

                    <span>
                      {row.document}
                    </span>

                  )}

                </td>

                {/* ACTION */}

                <td>

                  {editingId === row.id ? (

                    <div className={styles.editActions}>

                      <button
                        type="button"
                        className={styles.saveBtn}
                        onClick={() =>
                          handleSaveEdit(row.id)
                        }
                      >
                        Save
                      </button>

                      <button
                        type="button"
                        className={styles.cancelBtn}
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </button>

                    </div>

                  ) : (

                    <button
                      type="button"
                      className={styles.editBtn}
                      onClick={() => handleEdit(row)}
                    >
                      Edit
                    </button>

                  )}

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* ================= ADD BUTTON ================= */}

      <div className={styles.addButtonWrapper}>

        <button
          type="button"
          className={styles.addBtn}
          onClick={() => setShowAddPopup(true)}
        >
          + Add
        </button>

      </div>

      {/* ================= ADD POPUP ================= */}

      {showAddPopup && (

        <div
          className={styles.modalOverlay}
          onClick={() => setShowAddPopup(false)}
        >

          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >

            <div className={styles.modalHeader}>

              <h3>
                Add Document
              </h3>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowAddPopup(false)}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleAddDocument}>

              <div className={styles.formGroup}>

                <label>
                  Document ID
                </label>

                <input
                  type="text"
                  value={String(
                    documents.length + 1
                  ).padStart(2, "0")}
                  disabled
                />

                <small>
                  Document ID will be generated automatically.
                </small>

              </div>

              <div className={styles.formGroup}>

                <label>
                  Document
                  <span>*</span>
                </label>

                <input
                  type="text"
                  name="document"
                  value={newDocument.document}
                  onChange={handleNewDocumentChange}
                  placeholder="Enter document name"
                  autoFocus
                />

              </div>

              <div className={styles.modalActions}>

                <button
                  type="button"
                  className={styles.modalCancelBtn}
                  onClick={() =>
                    setShowAddPopup(false)
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.modalSaveBtn}
                >
                  Add Document
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      <Outlet />

    </div>
  );
}