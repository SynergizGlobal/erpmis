import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaDownload,
  FaFileExcel,
  FaPaperclip,
  FaPlus,
  FaRegFileAlt,
  FaTrash
} from "react-icons/fa";
import styles from "./MaterialReceiptsForm.module.css";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";

const createEmptyMaterialRow = (id) => ({
  id,
  materialCode: "",
  materialName: "",
  specification: "",
  size: "",
  unit: "",
  quantity: "",
  remarks: ""
});

const calculateTotalQuantity = (rows) => {
  const eligibleRows = rows
    .map((row) => ({
      unit: String(row.unit ?? "").trim().toLowerCase(),
      quantityText: String(row.quantity ?? "").trim()
    }))
    .filter(({ unit, quantityText }) => {
      if (!unit || !quantityText) return false;
      return Number.isFinite(Number(quantityText));
    });

  if (eligibleRows.length === 0) {
    return "—";
  }

  const units = new Set(eligibleRows.map(({ unit }) => unit));

  if (units.size !== 1) {
    return "—";
  }

  const total = eligibleRows.reduce(
    (sum, { quantityText }) => sum + Number(quantityText),
    0
  );

  return String(Number(total.toFixed(3)));
};

const MATERIAL_UNIT_OPTIONS = ["Cum", "MT", "Bag", "Nos", "Kg"];
const MATERIAL_ROW_SCROLL_THRESHOLD = 5;

export default function MaterialReceiptsForm() {
  const { id } = useParams();
  const isEditMode = !!id;

  const navigate = useNavigate();
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materialOptions, setMaterialOptions] = useState([]);
  const [selectedImportFile, setSelectedImportFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [materialRows, setMaterialRows] = useState([
    createEmptyMaterialRow(1)
  ]);
  const importFileInputRef = useRef(null);
  const nextMaterialRowId = useRef(2);
  const materialTableContainerRef = useRef(null);
  const shouldScrollToNewRowRef = useRef(false);
  const totalQuantity = calculateTotalQuantity(materialRows);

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
    if (!shouldScrollToNewRowRef.current) {
      return undefined;
    }

    shouldScrollToNewRowRef.current = false;

    if (materialRows.length <= MATERIAL_ROW_SCROLL_THRESHOLD) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      const container = materialTableContainerRef.current;

      if (container) {
        container.scrollTo({
          top: Math.max(
            0,
            container.scrollHeight - container.clientHeight
          ),
          behavior: "smooth"
        });
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [materialRows.length]);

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
    shouldScrollToNewRowRef.current = true;

    setMaterialRows((rows) => [
      ...rows,
      createEmptyMaterialRow(rowId)
    ]);
  };

  const handleMaterialSelectionChange = (
    rowId,
    newMaterialCode
  ) => {
    const selectedMaterial = materialOptions.find(
      (material) => material.materialCode === newMaterialCode
    );

    if (newMaterialCode && !selectedMaterial) {
      return;
    }

    setMaterialRows((rows) =>
      rows.map((row) => {
        if (
          row.id !== rowId ||
          row.materialCode === newMaterialCode
        ) {
          return row;
        }

        return {
          ...createEmptyMaterialRow(row.id),
          materialCode: newMaterialCode,
          materialName: selectedMaterial?.materialName || ""
        };
      })
    );
  };

  const handleMaterialDetailChange = (rowId, field, value) => {
    setMaterialRows((rows) =>
      rows.map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row
      )
    );
  };

  const handleDeleteMaterialRow = (rowId) => {
    setMaterialRows((rows) => {
      const rowExists = rows.some((row) => row.id === rowId);

      if (!rowExists) {
        return rows;
      }

      if (rows.length === 1) {
        return [createEmptyMaterialRow(rows[0].id)];
      }

      return rows.filter((row) => row.id !== rowId);
    });
  };

  const handleImportFileChange = async (event) => {
    const input = event.target;
    const file = input.files?.[0];

    if (!file) return;

    setSelectedImportFile(file);
    setIsImporting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post(
        `${API_BASE_URL}/material-receipt/import-items`,
        formData
      );

      if (!response.data?.success) {
        alert(
          response.data?.message ||
            "Failed to process the Excel file."
        );
        return;
      }

      const items = Array.isArray(response.data.data)
        ? response.data.data
        : [];

      if (items.length === 0) {
        alert("No material rows were returned from the Excel file.");
        return;
      }

      const invalidRows = items.filter(
        (item) => item.errorMessage?.trim()
      );

      if (invalidRows.length > 0) {
        const validationMessage = invalidRows
          .map(
            (item) =>
              `Row ${item.rowNumber}: ${item.errorMessage}`
          )
          .join("\n");

        alert(
          `The Excel file contains invalid rows:\n${validationMessage}`
        );
        return;
      }

      const importedRows = items.map((item, index) => ({
        id: index + 1,
        materialCode: item.materialCode ?? "",
        materialName: item.material ?? "",
        specification: item.specification ?? "",
        size: item.sizeType ?? "",
        unit: item.unit ?? "",
        quantity:
          item.quantity === null || item.quantity === undefined
            ? ""
            : String(item.quantity),
        remarks: item.remarks ?? ""
      }));

      setMaterialRows(importedRows);
      nextMaterialRowId.current = importedRows.length + 1;
    } catch (error) {
      console.error("Error importing material items:", error);
      alert(
        error.response?.data?.message ||
          "Failed to process the Excel file. Please try again."
      );
    } finally {
      setIsImporting(false);
      input.value = "";
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await api.get(
        `${API_BASE_URL}/material-receipt/download-template`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = url;
      link.download = "Material_Items_Template.xlsx";
      link.click();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading material template:", error);
      alert("Failed to download template. Please try again.");
    }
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
    if (isImporting) return;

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
    if (isImporting) return;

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

            <section
              className={styles.receiptDetailsSection}
              aria-labelledby="receipt-details-title"
            >
              <h6
                id="receipt-details-title"
                className={styles.sectionHeading}
              >
                Receipt Details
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
                <label>Section</label>

                <select
                  {...register("section")}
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
                <label>
                  Invoice No. <span className="red">*</span>
                </label>

                <input
                  type="text"
                  {...register("invoiceNo", {
                    required: "Invoice No. is required"
                  })}
                  className="form-control"
                  placeholder="Enter Invoice No."
                />
                {errors.invoiceNo && (
                  <span className="red">{errors.invoiceNo.message}</span>
                )}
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
            </section>

            {/* =================================================
                MATERIAL DETAILS
            ================================================= */}

            <section
              className={styles.materialDetailsSection}
              aria-labelledby="material-details-title"
            >
              <h6
                id="material-details-title"
                className={styles.sectionHeading}
              >
                Material Details
              </h6>

              <div className={styles.materialActions}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddMaterialRow}
                disabled={isImporting}
              >
                <FaPlus size={10} />
                <span>Add Item</span>
              </button>

              <button
                type="button"
                className="btn btn-white"
                onClick={() => importFileInputRef.current?.click()}
                disabled={isImporting}
              >
                <FaFileExcel size={11} />
                <span>
                  {isImporting ? "Processing..." : "Import from Excel"}
                </span>
              </button>

              <input
                ref={importFileInputRef}
                type="file"
                accept=".xls,.xlsx"
                onChange={handleImportFileChange}
                disabled={isImporting}
                hidden
              />

              <button
                type="button"
                className="btn btn-white"
                onClick={handleDownloadTemplate}
                disabled={isImporting}
              >
                <FaDownload size={11} />
                <span>Download Template</span>
              </button>

              {selectedImportFile && (
                <small
                  className="text-muted"
                  title={selectedImportFile.name}
                >
                  Selected: {selectedImportFile.name}
                </small>
              )}
              </div>

              <div className="row mt-1 mb-2">
                <div
                  ref={materialTableContainerRef}
                  className={`table-responsive dataTable ${
                    materialRows.length > MATERIAL_ROW_SCROLL_THRESHOLD
                      ? styles.scrollableMaterialTable
                      : ""
                  }`}
                >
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
                    {materialRows.map((row, index) => {
                      const hasMaterialOption = materialOptions.some(
                        (material) =>
                          material.materialCode === row.materialCode
                      );
                      const unitOptions =
                        row.unit &&
                        !MATERIAL_UNIT_OPTIONS.includes(row.unit)
                          ? [...MATERIAL_UNIT_OPTIONS, row.unit]
                          : MATERIAL_UNIT_OPTIONS;

                      return (
                        <tr key={row.id}>
                        <td>{index + 1}</td>
                        <td>
                          <select
                            className={`form-control ${styles.materialControl}`}
                            value={row.materialCode}
                            disabled={isImporting}
                            onChange={(e) =>
                              handleMaterialSelectionChange(
                                row.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select Material</option>
                            {row.materialCode && !hasMaterialOption && (
                              <option value={row.materialCode}>
                                {row.materialName || row.materialCode}
                              </option>
                            )}
                            {materialOptions.map((material) => (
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
                            value={row.specification}
                            disabled={isImporting || !row.materialCode}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.id,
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
                            value={row.size}
                            disabled={isImporting || !row.materialCode}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.id,
                                "size",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <select
                            className={`form-control ${styles.materialControl}`}
                            value={row.unit}
                            disabled={isImporting || !row.materialCode}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.id,
                                "unit",
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select Unit</option>
                            {unitOptions.map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.001"
                            className={`form-control ${styles.materialControl}`}
                            placeholder="Enter Quantity"
                            value={row.quantity}
                            disabled={isImporting || !row.materialCode}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.id,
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
                            value={row.remarks}
                            disabled={isImporting || !row.materialCode}
                            onChange={(e) =>
                              handleMaterialDetailChange(
                                row.id,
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
                            disabled={isImporting}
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
                      <td>{totalQuantity}</td>
                      <td colSpan="2"></td>
                    </tr>
                  </tfoot>
                  </table>
                </div>
              </div>

              {/* =================================================
    DOCUMENT CHECKLIST
================================================= */}

              <section
                className={styles.documentChecklist}
                aria-labelledby="document-checklist-title"
              >
              <header className={styles.documentChecklistHeader}>
                <div className={styles.documentChecklistIntro}>
                  <h6
                    id="document-checklist-title"
                    className={styles.documentSubsectionHeading}
                  >
                    Document Checklist
                  </h6>

                  <p>
                    Upload all required documents for this material receipt.
                    (Document requirement is as per Material Master
                    configuration)
                  </p>
                </div>

                <div
                  className={styles.documentLegend}
                  aria-label="Document status legend"
                >
                  <span className={styles.legendItem}>
                    <FaPaperclip
                      className={styles.uploadedIcon}
                      aria-hidden="true"
                    />
                    Uploaded
                  </span>

                  <span className={styles.legendItem}>
                    <FaPaperclip
                      className={styles.notUploadedIcon}
                      aria-hidden="true"
                    />
                    Not Uploaded
                  </span>

                  <span className={styles.legendItem}>
                    <span className={styles.mandatoryMark}>*</span>
                    Mandatory
                  </span>
                </div>
              </header>

              <div className={styles.documentList} role="list">
                {documents.map((doc) => {
                  const trimmedName = doc.name.trim();
                  const isRequired = trimmedName.endsWith("*");
                  const displayName = trimmedName.replace(/\s*\*+$/, "");

                  return (
                    <div
                      key={doc.id}
                      className={styles.documentRow}
                      role="listitem"
                    >
                      <FaRegFileAlt
                        className={styles.documentTypeIcon}
                        aria-hidden="true"
                      />

                      <div className={styles.documentDetails}>
                        <div className={styles.documentName}>
                          <span className={styles.documentNameText}>
                            {displayName}
                          </span>

                          {isRequired && (
                            <span
                              className={styles.mandatoryMark}
                              aria-label="Mandatory"
                            >
                              *
                            </span>
                          )}
                        </div>

                        {doc.file && (
                          <div
                            className={styles.documentFileName}
                            title={doc.file.name}
                          >
                            {doc.file.name}
                          </div>
                        )}
                      </div>

                      <div className={styles.documentActions}>
                        {doc.file ? (
                          <>
                            <span className={styles.documentStatus}>
                              <FaPaperclip
                                className={styles.uploadedIcon}
                                aria-hidden="true"
                              />
                              <span className={styles.visuallyHidden}>
                                Uploaded
                              </span>
                            </span>

                            <button
                              type="button"
                              className={styles.removeDocumentButton}
                              onClick={() => handleDeleteDocument(doc.id)}
                              aria-label={`Remove ${displayName}`}
                              title="Remove uploaded document"
                            >
                              <FaTrash aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <label className={styles.uploadDocumentButton}>
                            <FaPaperclip aria-hidden="true" />

                            <span className={styles.visuallyHidden}>
                              Upload {displayName}
                            </span>

                            <input
                              type="file"
                              className={styles.visuallyHidden}
                              onChange={(event) =>
                                handleUpload(doc.id, event)
                              }
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </section>
            </section>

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
                disabled={isImporting}
              >
                SAVE AS DRAFT
              </button>

              {isEditMode ? (
                <>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isImporting}
                  >
                    ✓ Accept
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={isImporting}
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
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isImporting}
                >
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
