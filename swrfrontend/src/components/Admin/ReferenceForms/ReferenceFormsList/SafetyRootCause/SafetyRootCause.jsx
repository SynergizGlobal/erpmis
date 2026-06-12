import React, { useState } from "react";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
} from "react-icons/fa";

import Swal from "sweetalert2";
import styles from './SafetyRootCause.module.css';

export default function SafetyRootCause() {
const [data, setData] = useState([
    {
      id: 1,
      rootCause: "High",
      safety: "",
    },
    {
      id: 2,
      rootCause: "Medium",
      safety: "(2)"
    }
  ]);

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);

  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const [showErrorModal, setShowErrorModal] = useState(false);

  const [saving, setSaving] = useState(false);

  const [editIndex, setEditIndex] = useState(null);

  const [formData, setFormData] = useState({
    rootCause: "",
    safety: "",
  });

  const [updateData, setUpdateData] = useState({
    rootCause: "",
    safety: ""
  });

  const [errors, setErrors] = useState({});

  const [updateErrors, setUpdateErrors] = useState({});

  /* ================= VALIDATION ================= */

  const validate = (values, isUpdate = false) => {

    const obj = {};

    if (!values.rootCause.trim()) {
      obj.rootCause = "Root Cause is required";
    }


    const duplicate = data.some((d, index) => {

      if (isUpdate && index === editIndex) return false;

      return (
        d.rootCause.toLowerCase() === values.rootCause.toLowerCase()
      );
    });

    if (duplicate) {
      obj.rootCause = "Root Cause already exists";
    }

    return obj;
  };

  /* ================= ADD ================= */

  const handleAdd = () => {

    const validation = validate(formData);

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);

    const newItem = {
      id: Date.now(),
      ...formData
    };

    setData([newItem, ...data]);

    setTimeout(() => {

      setSaving(false);

      setShowModal(false);

      setFormData({
        rootCause: "",
        safety: ""
      });

      Swal.fire(
        "Success",
        "Inspection Item Added Successfully",
        "success"
      );

    }, 600);
  };

  /* ================= EDIT ================= */

  const handleEdit = (item, index) => {

    setEditIndex(index);

    setUpdateData({
      rootCause: item.rootCause,
      safety: item.safety
    });

    setShowUpdateModal(true);
  };

  /* ================= UPDATE ================= */

  const handleUpdate = () => {

    const validation = validate(updateData, true);

    if (Object.keys(validation).length > 0) {
      setUpdateErrors(validation);
      return;
    }

    setSaving(true);

    const updated = [...data];

    updated[editIndex] = {
      ...updated[editIndex],
      ...updateData
    };

    setData(updated);

    setTimeout(() => {

      setSaving(false);

      setShowUpdateModal(false);

      Swal.fire(
        "Updated",
        "Inspection Item Updated Successfully",
        "success"
      );

    }, 600);
  };

  /* ================= DELETE ================= */

  const handleDelete = async (index) => {

    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete"
    });

    if (!result.isConfirmed) return;

    const updated = [...data];

    updated.splice(index, 1);

    setData(updated);

    Swal.fire(
      "Deleted",
      "Inspection Item Deleted",
      "success"
    );
  };

  /* ================= FILTER ================= */

  const filteredData = data.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (

    <div className={styles.container}>

      <div className="card">

        <div className="formHeading">
          <h2 className="center-align">
            Root Cause
          </h2>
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
              <FaPlusCircle />
              &nbsp; Add Root Cause
            </button>

          </div>

          {/* SEARCH */}

          <div className={styles.searchBox}>

            <input
              type="text"
              placeholder="Search root causes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <span
                className={styles.clear}
                onClick={() => setSearch("")}
              >
                <FaTimes />
              </span>
            )}

          </div>

          {/* TABLE */}

          <div className={`dataTable ${styles.tableWrapper}`}>

            <table className={styles.table}>

              <thead>

                <tr>
                  <th>Root Cause</th>
                  <th>Safety</th>
                  <th className={styles.actionCol}>
                    Actions
                  </th>
                </tr>

              </thead>

              <tbody>

                {filteredData.length > 0 ? (

                  filteredData.map((item, index) => (

                    <tr key={item.id}>

                      <td>{item.rootCause}</td>

                      <td>{item.safety}</td>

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
                            onClick={() => handleDelete(index)}
                          >
                            <FaTrash />
                          </button>

                        </div>

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>

                    <td
                      colSpan="4"
                      className="center-align p-20"
                    >
                      No records found
                    </td>

                  </tr>

                )}

              </tbody>

            </table>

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

              <span>Add Root Cause</span>

              <FaTimes
                className={styles.close}
                onClick={() => setShowModal(false)}
              />

            </div>

            <div className={styles.modalBody}>

              <div className="form-row">

                <div className="form-field">
                  <label>Root Cause</label>
                  <input
                    type="text"
                    value={formData.rootCause}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        rootCause: e.target.value
                      })
                    }
                  />
                  {errors.rootCause && (
                    <span className="error-msg">
                      {errors.rootCause}
                    </span>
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

              <span>Update Root Cause</span>

              <FaTimes
                className={styles.close}
                onClick={() => setShowUpdateModal(false)}
              />

            </div>

            <div className={styles.modalBody}>

              <div className="form-row">

                <div className="form-field">
                  <label>Root Cause</label>
                  <input
                    type="text"
                    value={updateData.rootCause}
                    onChange={(e) =>
                      setUpdateData({
                        ...updateData,
                        rootCause: e.target.value
                      })
                    }
                  />
                  {updateErrors.rootCause && (
                    <span className="error-msg">
                      {updateErrors.rootCause}
                    </span>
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