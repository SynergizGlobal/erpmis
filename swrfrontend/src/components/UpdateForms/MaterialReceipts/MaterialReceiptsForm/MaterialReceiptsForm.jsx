import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { FaFileExcel, FaPlus, FaUpload, FaTrash } from "react-icons/fa";
import styles from "./MaterialReceiptsForm.module.css";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";

export default function MaterialReceiptsForm() {
  const { id } = useParams();
  const isEditMode = !!id;

  const navigate = useNavigate();
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materialOptions, setMaterialOptions] = useState([]);
  const [materialState, setMaterialState] = useState({
    rows: [{ id: 1, materialCode: "" }],
    detailsByCode: {}
  });
  const nextMaterialRowId = useRef(2);

  /* =====================================================
     FORM DATA
  ===================================================== */

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors }
  } = useForm({
    shouldFocusError: true,
    mode: "onBlur",
    defaultValues: {
      project: isEditMode ? "Doubling Hospet–Hubballi" : "",
      section: isEditMode ? "Hospet – Hubballi" : "",
      contract: isEditMode ? "SWR/HPL/HL/CI/01" : "",
      workPackage: isEditMode ? "Earthwork" : "",
      supplier: isEditMode ? "ABC Suppliers" : "",
      batchLotNo: isEditMode ? "BOS-08082026-01" : "",
      invoiceNo: isEditMode ? "INV-784512" : "",
      vehicleChallanNo: isEditMode ? "KA-34-M-1234" : "",
      dateOfDelivery: isEditMode ? "2026-08-08" : "",
      remarks: ""
    }
  });

  const selectedProject = watch("project");

  /* =====================================================
     DOCUMENTS
  ===================================================== */

  const [documents, setDocuments] = useState([
    {
      id: 1,
      name: "Invoice / Tax Invoice *",
      description: "Supplier invoice for this material",
      file: null
    },
    {
      id: 2,
      name: "Delivery Challan *",
      description: "Material delivery challan / LR",
      file: null
    },
    {
      id: 3,
      name: "Manufacturer Test Certificate (MTC) *",
      description: "Manufacturer test certificate (if applicable)",
      file: null
    },
    {
      id: 4,
      name: "Material Photograph *",
      description: "Clear photograph of material at site",
      file: null
    },
    {
      id: 5,
      name: "Source Approval",
      description: "Source approval / quarry license (if applicable)",
      file: null
    },
    {
      id: 6,
      name: "Weigh Bridge Slip",
      description: "Weight slip (if applicable)",
      file: null
    },
    {
      id: 7,
      name: "Source Approval / Quarry License",
      description: "Optional",
      file: null
    },
    {
      id: 8,
      name: "Other Documents",
      description: "Optional",
      file: null
    }
  ]);

  /* =====================================================
     ENGINEER REVIEW
  ===================================================== */

  const [reviewData, setReviewData] = useState({
    verifiedQuantity: isEditMode ? "650.000" : "",
    unit: isEditMode ? "Cum" : "",
    acceptedRejected: "",
    remarks: "",
    reviewedBy: "",
    reviewDate: ""
  });

  useEffect(() => {
    console.log({materialState})
  }, [materialState])

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-projects`)
      .then((res) => {
        if (res.data.success) {
          console.log("All project", res.data.data);
          setProjectOptions([...res.data.data]);
        }
      })
      .catch((err) => console.error("Error loading projects:", err));
  }, []);

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-materials`)
      .then((res) => {
        if (res.data.success) {
          setMaterialOptions([...res.data.data]);
        }
      })
      .catch((err) => console.error("Error loading materials:", err));
  }, []);

  useEffect(() => {
    if (selectedProject) {
      setSectionOptions([]);

      api
        .get(`${API_BASE_URL}/material-receipt/dropdown-sections`, {
          params: { projectIdFk: selectedProject }
        })
        .then((res) => {
          if (res.data.success) {
            console.log("All sections", res.data.data);
            setSectionOptions([...res.data.data]);
          }
        })
        .catch((err) => console.error("Error loading sections:", err));
    } else {
      setSectionOptions([]);
    }
  }, [selectedProject]);

  useEffect(() => {
    if (selectedProject) {
      setContractOptions([]);

      api
        .get(`${API_BASE_URL}/material-receipt/dropdown-contracts`, {
          params: { projectIdFk: selectedProject }
        })
        .then((res) => {
          if (res.data.success) {
            console.log("All contracts", res.data.data);
            setContractOptions([...res.data.data]);
          }
        })
        .catch((err) => console.error("Error loading contracts:", err));
    } else {
      setContractOptions([]);
    }
  }, [selectedProject]);

  /* =====================================================
     REVIEW CHANGE
  ===================================================== */

  const handleReviewChange = (e) => {
    const { name, value } = e.target;

    setReviewData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =====================================================
     MATERIAL ROWS
  ===================================================== */

  const handleAddMaterialRow = () => {
    const rowId = nextMaterialRowId.current;
    nextMaterialRowId.current += 1;

    setMaterialState((prev) => ({
      ...prev,
      rows: [...prev.rows, { id: rowId, materialCode: "" }]
    }));
  };

  const handleMaterialSelectionChange = (rowId, newMaterialCode) => {
    const selectedMaterial = materialOptions.find(
      (material) => material.materialCode === newMaterialCode
    );

    setMaterialState((prev) => {
      const currentRow = prev.rows.find((row) => row.id === rowId);

      if (!currentRow || currentRow.materialCode === newMaterialCode) {
        return prev;
      }

      const isDuplicate =
        Boolean(newMaterialCode) &&
        prev.rows.some(
          (row) => row.id !== rowId && row.materialCode === newMaterialCode
        );

      if ((newMaterialCode && !selectedMaterial) || isDuplicate) {
        return prev;
      }

      const nextDetailsByCode = { ...prev.detailsByCode };

      if (currentRow.materialCode) {
        delete nextDetailsByCode[currentRow.materialCode];
      }

      if (newMaterialCode) {
        nextDetailsByCode[newMaterialCode] = {
          materialCode: newMaterialCode,
          materialName: selectedMaterial.materialName,
          specification: "",
          size: "",
          unit: "",
          quantity: "",
          remarks: ""
        };
      }

      return {
        rows: prev.rows.map((row) =>
          row.id === rowId
            ? { ...row, materialCode: newMaterialCode }
            : row
        ),
        detailsByCode: nextDetailsByCode
      };
    });
  };

  const handleMaterialDetailChange = (materialCode, field, value) => {
    setMaterialState((prev) => {
      const materialDetails = prev.detailsByCode[materialCode];

      if (!materialDetails) {
        return prev;
      }

      return {
        ...prev,
        detailsByCode: {
          ...prev.detailsByCode,
          [materialCode]: {
            ...materialDetails,
            [field]: value
          }
        }
      };
    });
  };

  const handleDeleteMaterialRow = (rowId) => {
    setMaterialState((prev) => {
      const rowToDelete = prev.rows.find((row) => row.id === rowId);

      if (!rowToDelete) {
        return prev;
      }

      const nextDetailsByCode = { ...prev.detailsByCode };

      if (rowToDelete.materialCode) {
        delete nextDetailsByCode[rowToDelete.materialCode];
      }

      const nextRows =
        prev.rows.length === 1
          ? [{ ...rowToDelete, materialCode: "" }]
          : prev.rows.filter((row) => row.id !== rowId);

      return {
        rows: nextRows,
        detailsByCode: nextDetailsByCode
      };
    });
  };

  /* =====================================================
     DOCUMENT UPLOAD
  ===================================================== */

  const handleUpload = (id, e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              file: file
            }
          : doc
      )
    );
  };

  /* =====================================================
     DELETE DOCUMENT
  ===================================================== */

  const handleDeleteDocument = (id) => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              file: null
            }
          : doc
      )
    );
  };

  /* =====================================================
     SUBMIT
  ===================================================== */

  const onSubmit = (formData) => {
    console.log("Material Receipt Data:", formData);
    console.log("Documents:", documents);

    if (isEditMode) {
      console.log("Engineer Review:", reviewData);

      alert("Material Receipt updated successfully.");
    } else {
      alert("Material Receipt submitted successfully.");
    }

    navigate(-1);
  };

  /* =====================================================
     SAVE DRAFT
  ===================================================== */

  const handleSaveDraft = () => {
    const formData = getValues();

    console.log("Draft Data:", formData);
    console.log("Draft Documents:", documents);

    alert(
      isEditMode
        ? "Material Receipt draft updated."
        : "Material Receipt saved as draft."
    );
  };

  /* =====================================================
     CANCEL
  ===================================================== */

  const handleCancel = () => {
    navigate(-1);
  };

  return (
    <div className={`${styles.container} container-padding`}>
      <div className="card">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {isEditMode ? "Material Receipt" : "Material Receipt Form"}
          </h2>
        </div>

        <div className={`innerPage ${styles.materialReceiptFormInner}`}>
          <form onSubmit={handleSubmit(onSubmit)}>
            {/* =================================================
                MATERIAL RECEIPT DETAILS
            ================================================= */}

            <h6 className="d-flex align-items-center mt-1 mb-2">
              <span className={styles.sectionNumber}>1</span>

              <span className="ms-1">Receipt Details</span>
            </h6>

            <div className="form-row">
              {/* PROJECT */}

              <div className="form-field">
                <label>
                  Project <span className="red">*</span>
                </label>

                <select
                  {...register("project", {
                    required: "Project is required",
                    onChange: () => {
                      setValue("section", "");
                      setValue("contract", "");
                    }
                  })}
                  className="form-control"
                  disabled={isEditMode || !projectOptions.length}
                >
                  <option value="">Select Project</option>
                  {projectOptions.map((opt) => (
                    <option
                      value={opt.projectIdFk}
                      key={opt.projectIdFk}
                    >{`${opt.projectIdFk}- ${opt.projectName}`}</option>
                  ))}
                </select>
                {errors.project && (
                  <span className="red">{errors.project.message}</span>
                )}
              </div>

              {/* SECTION */}

              <div className="form-field">
                <label>
                  Section <span className="red">*</span>
                </label>

                <select
                  {...register("section", {
                    required: "Section is required"
                  })}
                  className="form-control"
                  disabled={!selectedProject}
                >
                  <option value="">Select Section</option>
                  {sectionOptions.map((opt) => (
                    <option value={opt.section_id} key={opt.section_id}>
                      {`${opt.section_id}- ${opt.section_name}`}
                    </option>
                  ))}
                </select>
                {errors.section && (
                  <span className="red">{errors.section.message}</span>
                )}
              </div>

              {/* CONTRACT */}

              <div className="form-field">
                <label>
                  Contract <span className="red">*</span>
                </label>

                <select
                  {...register("contract", {
                    required: "Contract is required"
                  })}
                  className="form-control"
                  disabled={!selectedProject}
                >
                  <option value="">Select Contract</option>
                  {contractOptions.map((opt) => (
                    <option value={opt.id} key={opt.id}>
                      {`${opt.id}- ${opt.name}`}
                    </option>
                  ))}
                </select>
                {errors.contract && (
                  <span className="red">{errors.contract.message}</span>
                )}
              </div>

              {/* SUPPLIER */}

              <div className="form-field">
                <label>
                  Source / Supplier <span className="red">*</span>
                </label>

                <input
                  type="text"
                  {...register("supplier", {
                    required: "Source / Supplier is required"
                  })}
                  className="form-control"
                  placeholder="Enter Source / Supplier"
                />
                {errors.supplier && (
                  <span className="red">{errors.supplier.message}</span>
                )}
              </div>

              {/* BATCH */}

              <div className="form-field">
                <label>
                  Batch / Lot No.
                  <span className="red">*</span>
                </label>

                <input
                  type="text"
                  {...register("batchLotNo", {
                    required: "Batch / Lot No. is required"
                  })}
                  className="form-control"
                  placeholder="Enter Batch / Lot No."
                />
                {errors.batchLotNo && (
                  <span className="red">{errors.batchLotNo.message}</span>
                )}
              </div>

              {/* INVOICE */}

              <div className="form-field">
                <label>Invoice No.</label>

                <input
                  type="text"
                  {...register("invoiceNo")}
                  className="form-control"
                  placeholder="Enter Invoice No."
                />
              </div>

              {/* VEHICLE */}

              <div className="form-field">
                <label>Vehicle / Challan No.</label>

                <input
                  type="text"
                  {...register("vehicleChallanNo")}
                  className="form-control"
                  placeholder="Enter Vehicle / Challan No."
                />
              </div>

              {/* DATE */}

              <div className="form-field">
                <label>
                  Date of Delivery
                  <span className="red">*</span>
                </label>

                <input
                  type="date"
                  {...register("dateOfDelivery", {
                    required: "Date of Delivery is required"
                  })}
                  className="form-control"
                />
                {errors.dateOfDelivery && (
                  <span className="red">{errors.dateOfDelivery.message}</span>
                )}
              </div>

              {/* REMARKS */}

              <div className="form-field">
                <label>Remarks</label>

                <textarea
                  {...register("remarks")}
                  className="form-control"
                  placeholder="Enter Remarks (Optional)"
                  rows="2"
                />
              </div>
            </div>

            {/* =================================================
                MATERIAL DETAILS
            ================================================= */}

            <h6 className="d-flex align-items-center mt-2 mb-1">
              <span className={styles.sectionNumber}>2</span>
              <span className="ms-1">Material Details</span>
            </h6>

            <div className={styles.materialActions}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddMaterialRow}
              >
                <FaPlus size={10} />
                <span>Add Item</span>
              </button>

              <button type="button" className="btn btn-white">
                <FaFileExcel size={11} />
                <span>Import from Excel</span>
              </button>
            </div>

            <div className="row mt-1 mb-2">
              <div className="table-responsive dataTable">
                <table
                  className={`table table-bordered align-middle ${styles.materialTable}`}
                >
                  <thead className="table-light">
                    <tr>
                      <th className={styles.serialColumn}>Sr. No.</th>
                      <th>
                        Material <span className="red">*</span>
                      </th>
                      <th>Specification / Grade</th>
                      <th>Size / Type</th>
                      <th className={styles.unitColumn}>
                        Unit <span className="red">*</span>
                      </th>
                      <th className={styles.quantityColumn}>
                        Quantity <span className="red">*</span>
                      </th>
                      <th>Remarks</th>
                      <th className={styles.actionColumn}>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {materialState.rows.map((row, index) => {
                      const materialDetails =
                        materialState.detailsByCode[row.materialCode];
                      const availableMaterialOptions = materialOptions.filter(
                        (material) =>
                          !materialState.rows.some(
                            (otherRow) =>
                              otherRow.id !== row.id &&
                              otherRow.materialCode === material.materialCode
                          )
                      );

                      return (
                        <tr key={row.id}>
                        <td>{index + 1}</td>
                        <td>
                          <select
                            className={`form-control ${styles.materialControl}`}
                            value={row.materialCode}
                            onChange={(e) =>
                              handleMaterialSelectionChange(
                                row.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select Material</option>
                            {availableMaterialOptions.map((material) => (
                              <option
                                key={material.materialCode}
                                value={material.materialCode}
                              >
                                {material.materialName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className={`form-control ${styles.materialControl}`}
                            placeholder="Enter Specification / Grade"
                            value={materialDetails?.specification || ""}
                            disabled={!materialDetails}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.materialCode,
                                "specification",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className={`form-control ${styles.materialControl}`}
                            placeholder="Enter Size / Type"
                            value={materialDetails?.size || ""}
                            disabled={!materialDetails}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.materialCode,
                                "size",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <select
                            className={`form-control ${styles.materialControl}`}
                            value={materialDetails?.unit || ""}
                            disabled={!materialDetails}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.materialCode,
                                "unit",
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select Unit</option>
                            <option>Cum</option>
                            <option>MT</option>
                            <option>Bag</option>
                            <option>Nos</option>
                            <option>Kg</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.001"
                            className={`form-control ${styles.materialControl}`}
                            placeholder="Enter Quantity"
                            value={materialDetails?.quantity || ""}
                            disabled={!materialDetails}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.materialCode,
                                "quantity",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className={`form-control ${styles.materialControl}`}
                            placeholder="Enter Remarks"
                            value={materialDetails?.remarks || ""}
                            disabled={!materialDetails}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.materialCode,
                                "remarks",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => handleDeleteMaterialRow(row.id)}
                            title="Delete material"
                          >
                            <FaTrash size={11} />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>

                  <tfoot>
                    <tr className={styles.totalRow}>
                      <td colSpan="5" className="text-end">
                        Total Quantity (All Items)
                      </td>
                      <td>—</td>
                      <td colSpan="2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* =================================================
    DOCUMENT CHECKLIST
================================================= */}

            <h6 className="d-flex align-items-center mt-2 mb-1">
              <span className={styles.sectionNumber}>3</span>

              <span className="ms-1">Documents Checklist</span>
            </h6>

            <small className={styles.sectionHint}>
              Upload all required documents for this material receipt.
            </small>

            {/* =================================================
    ADD MODE - TABLE
================================================= */}

            {!isEditMode && (
              <div className="row mt-1 mb-2">
                <div className="table-responsive dataTable">
                  <table className="table table-bordered align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Document Name</th>

                        <th>Description</th>

                        <th>Upload</th>
                      </tr>
                    </thead>

                    <tbody>
                      {documents.map((doc) => (
                        <tr key={doc.id}>
                          <td>
                            <span className={styles.documentIcon}>📄</span>

                            {doc.name}
                          </td>

                          <td>{doc.file ? doc.file.name : doc.description}</td>

                          <td className="text-center">
                            {doc.file ? (
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => handleDeleteDocument(doc.id)}
                              >
                                <FaTrash size={11} />
                              </button>
                            ) : (
                              <label className={styles.uploadBtn}>
                                <FaUpload size={10} />

                                <span>Upload</span>

                                <input
                                  type="file"
                                  hidden
                                  onChange={(e) => handleUpload(doc.id, e)}
                                />
                              </label>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =================================================
      EDIT MODE - DOCUMENT CARDS
  ================================================= */}

            {isEditMode && (
              <div className={styles.editDocumentsGrid}>
                {documents.map((doc) => (
                  <div key={doc.id} className={styles.documentCard}>
                    {/* DOCUMENT HEADER */}

                    <div className={styles.documentCardHeader}>
                      <div className={styles.documentCardTitle}>
                        <span className={styles.documentIcon}>📄</span>

                        <span>{doc.name}</span>
                      </div>

                      <span
                        className={
                          doc.name.includes("*")
                            ? styles.requiredBadge
                            : styles.optionalBadge
                        }
                      >
                        {doc.name.includes("*") ? "Required" : "Optional"}
                      </span>
                    </div>

                    {/* DOCUMENT DESCRIPTION */}

                    <div className={styles.documentCardDescription}>
                      {doc.description}
                    </div>

                    {/* UPLOADED FILE */}

                    {doc.file ? (
                      <div className={styles.uploadedFile}>
                        <div className={styles.uploadedFileInfo}>
                          <span className={styles.fileSuccess}>✓</span>

                          <span className={styles.fileName}>
                            {doc.file.name}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={styles.deleteDocumentBtn}
                          onClick={() => handleDeleteDocument(doc.id)}
                          title="Delete document"
                        >
                          <FaTrash size={11} />
                        </button>
                      </div>
                    ) : (
                      <div className={styles.documentUploadArea}>
                        <label className={styles.editUploadBtn}>
                          <FaUpload size={11} />

                          <span>Upload</span>

                          <input
                            type="file"
                            hidden
                            onChange={(e) => handleUpload(doc.id, e)}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* =================================================
                ENGINEER REVIEW - EDIT ONLY
            ================================================= */}

            {isEditMode && (
              <>
                <h6 className="d-flex align-items-center mt-2 mb-1">
                  <span className={styles.sectionNumber}>4</span>

                  <span className="ms-1">Engineer Review</span>

                  <span className={styles.pendingBadge}>Pending</span>
                </h6>

                <div className="form-row">
                  {/* VERIFIED QUANTITY */}

                  <div className="form-field">
                    <label>
                      Verified Quantity
                      <span className="red">*</span>
                    </label>

                    <div className={styles.quantityRow}>
                      <input
                        type="number"
                        step="0.001"
                        name="verifiedQuantity"
                        value={reviewData.verifiedQuantity}
                        onChange={handleReviewChange}
                        className="form-control"
                      />

                      <select
                        name="unit"
                        value={reviewData.unit}
                        onChange={handleReviewChange}
                        className="form-control"
                      >
                        <option value="">Select</option>

                        <option>Cum</option>
                        <option>MT</option>
                        <option>Bag</option>
                      </select>
                    </div>
                  </div>

                  {/* ACCEPTED / REJECTED */}

                  <div className="form-field">
                    <label>
                      Accepted / Rejected
                      <span className="red">*</span>
                    </label>

                    <select
                      name="acceptedRejected"
                      value={reviewData.acceptedRejected}
                      onChange={handleReviewChange}
                      className="form-control"
                    >
                      <option value="">Select</option>

                      <option value="Accepted">Accepted</option>

                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  {/* REMARKS */}

                  <div className="form-field">
                    <label>Remarks</label>

                    <textarea
                      name="remarks"
                      value={reviewData.remarks}
                      onChange={handleReviewChange}
                      className="form-control"
                      placeholder="Enter remarks (optional)"
                      rows="3"
                    />
                  </div>

                  {/* REVIEWED BY */}

                  <div className="form-field">
                    <label>
                      Reviewed By
                      <span className="red">*</span>
                    </label>

                    <select
                      name="reviewedBy"
                      value={reviewData.reviewedBy}
                      onChange={handleReviewChange}
                      className="form-control"
                    >
                      <option value="">Select Engineer</option>

                      <option>Engineer 1</option>

                      <option>Engineer 2</option>
                    </select>
                  </div>

                  {/* REVIEW DATE */}

                  <div className="form-field">
                    <label>
                      Review Date
                      <span className="red">*</span>
                    </label>

                    <input
                      type="date"
                      name="reviewDate"
                      value={reviewData.reviewDate}
                      onChange={handleReviewChange}
                      className="form-control"
                    />
                  </div>
                </div>
              </>
            )}

            {/* =================================================
                BUTTONS
            ================================================= */}

            <div className="form-post-buttons">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveDraft}
              >
                SAVE AS DRAFT
              </button>

              {isEditMode ? (
                <>
                  <button type="submit" className="btn btn-primary">
                    ✓ Accept
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      setReviewData((prev) => ({
                        ...prev,
                        acceptedRejected: "Rejected"
                      }));

                      alert("Material Receipt marked as rejected.");
                    }}
                  >
                    ✕ Reject
                  </button>
                </>
              ) : (
                <button type="submit" className="btn btn-primary">
                  SUBMIT
                </button>
              )}

              <button
                type="button"
                className="btn btn-white"
                onClick={handleCancel}
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
