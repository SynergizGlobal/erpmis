import React, { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { createMaterialReceiptSchema } from "./MaterialReceiptsForm.schema";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";

const createEmptyMaterialRow = () => ({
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
      unit: String(row.unit ?? "")
        .trim()
        .toLowerCase(),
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
const DOCUMENT_STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  READY: "ready",
  ERROR: "error"
};

const getUniqueMaterialNames = (rows) => {
  const materialNames = new Map();

  rows.forEach((row) => {
    const materialName = String(row.materialName ?? "").trim();
    const normalizedName = materialName.toLowerCase();

    if (materialName && !materialNames.has(normalizedName)) {
      materialNames.set(normalizedName, materialName);
    }
  });
  return Array.from(materialNames.values());
};

const toNullableString = (value) => {
  const normalizedValue = String(value ?? "").trim();
  return normalizedValue || null;
};

const buildMaterialReceiptRequest = (formData, status) => {
  const uploadedDocuments = (formData.documents ?? []).filter(
    (document) => document.file
  );

  const items = (formData.materialRows ?? [])
    .filter((row) => toNullableString(row.materialCode))
    .map((row) => {
      const quantityText = String(row.quantity ?? "").trim();
      const quantity = Number(quantityText);

      return {
        materialCode: toNullableString(row.materialCode),
        gradeSpec: toNullableString(row.specification),
        sizeType: toNullableString(row.size),
        unit: toNullableString(row.unit),
        quantity: quantityText && Number.isFinite(quantity) ? quantity : null,
        itemBatchLotNo: null,
        remarks: toNullableString(row.remarks)
      };
    });
  return {
    payload: {
      receiptId: null,
      projectId: toNullableString(formData.project),
      sectionId: formData.section ? parseInt(formData.section) : null,
      contractId: toNullableString(formData.contract),
      vehicleChallanNo: toNullableString(formData.vehicleChallanNo),
      sourceSupplier: toNullableString(formData.supplier),
      batchLotNo: toNullableString(formData.batchLotNo),
      invoiceNo: toNullableString(formData.invoiceNo),
      placeChainage: null,
      remarks: toNullableString(formData.remarks),
      deliveryDate: toNullableString(formData.dateOfDelivery),
      status,
      items,
      documents: uploadedDocuments.map((document) => ({
        itemId: null,
        docType: toNullableString(document.name),
        filePath: null,
        mandatory: Boolean(document.mandatory)
      }))
    },
    files: uploadedDocuments.map((document) => document.file)
  };
};

const normalizeDocuments = (data, previousDocuments) => {
  const previousDocumentsById = new Map(
    previousDocuments.map((document) => [String(document.documentId), document])
  );
  const documentsById = new Map();

  (Array.isArray(data) ? data : []).forEach((item) => {
    if (item?.checklist !== true || item.documentId == null) {
      return;
    }

    const documentKey = String(item.documentId);
    const existingDocument = documentsById.get(documentKey);

    if (existingDocument) {
      existingDocument.mandatory =
        existingDocument.mandatory || Boolean(item.mandatory);
      return;
    }

    documentsById.set(documentKey, {
      id: item.documentId,
      documentId: item.documentId,
      name: String(item.documentName ?? "").trim(),
      mandatory: Boolean(item.mandatory),
      checklist: true,
      file: previousDocumentsById.get(documentKey)?.file ?? null
    });
  });

  return Array.from(documentsById.values());
};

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
  const [savingAction, setSavingAction] = useState(null);
  const importFileInputRef = useRef(null);
  const materialTableContainerRef = useRef(null);
  const shouldScrollToNewRowRef = useRef(false);
  const documentRequestIdRef = useRef(0);
  const validationSchema = useMemo(
    () => createMaterialReceiptSchema(isEditMode),
    [isEditMode]
  );

  /* =====================================================
     FORM DATA
  ===================================================== */

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    clearErrors,
    watch,
    formState: { errors, isSubmitted }
  } = useForm({
    resolver: zodResolver(validationSchema),
    shouldFocusError: true,
    mode: "onBlur",
    reValidateMode: "onChange",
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
      remarks: "",
      materialRows: [createEmptyMaterialRow()],
      documents: []
    }
  });

  const {
    fields: materialFields,
    append,
    remove,
    replace
  } = useFieldArray({
    control,
    name: "materialRows"
  });

  const watchedMaterialRows = useWatch({
    control,
    name: "materialRows",
    defaultValue: [createEmptyMaterialRow()]
  });
  const materialRows = useMemo(
    () => watchedMaterialRows ?? [],
    [watchedMaterialRows]
  );

  const totalQuantity = calculateTotalQuantity(materialRows);
  const hasSelectedMaterials = getUniqueMaterialNames(materialRows).length > 0;

  const selectedProject = watch("project");
  const isSaving = savingAction !== null;

  /* =====================================================
     DOCUMENTS
  ===================================================== */

  const watchedDocuments = useWatch({
    control,
    name: "documents",
    defaultValue: []
  });
  const documents = watchedDocuments ?? [];
  const [documentChecklistStatus, setDocumentChecklistStatus] = useState(
    DOCUMENT_STATUS.IDLE
  );
  const [documentChecklistError, setDocumentChecklistError] = useState("");
  const isLoadingDocuments =
    documentChecklistStatus === DOCUMENT_STATUS.LOADING;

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

    if (materialFields.length <= MATERIAL_ROW_SCROLL_THRESHOLD) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      const container = materialTableContainerRef.current;

      if (container) {
        container.scrollTo({
          top: Math.max(0, container.scrollHeight - container.clientHeight),
          behavior: "smooth"
        });
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [materialFields.length]);

  useEffect(() => {
    if (!isEditMode && isSubmitted) {
      void trigger("materialRows");
    }
  }, [isEditMode, isSubmitted, materialRows, trigger]);

  useEffect(() => {
    if (
      !isEditMode &&
      isSubmitted &&
      documentChecklistStatus === DOCUMENT_STATUS.READY
    ) {
      void trigger("documents");
    }
  }, [documents, documentChecklistStatus, isEditMode, isSubmitted, trigger]);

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

  const refreshDocumentsForRows = async (rows) => {
    const uniqueMaterialNames = getUniqueMaterialNames(rows);
    const requestId = ++documentRequestIdRef.current;

    if (uniqueMaterialNames.length === 0) {
      setValue("documents", [], {
        shouldDirty: false,
        shouldValidate: false
      });
      clearErrors("documents");
      setDocumentChecklistError("");
      setDocumentChecklistStatus(DOCUMENT_STATUS.IDLE);
      return;
    }

    setDocumentChecklistStatus(DOCUMENT_STATUS.LOADING);
    setDocumentChecklistError("");
    clearErrors("documents");

    try {
      const response = await api.post(
        `${API_BASE_URL}/material-receipt/documents-by-material`,
        { materialNames: uniqueMaterialNames }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Failed to load documents for the selected materials."
        );
      }

      if (requestId !== documentRequestIdRef.current) {
        return;
      }

      const previousDocuments = getValues("documents") ?? [];
      const nextDocuments = normalizeDocuments(
        response.data.data,
        previousDocuments
      );

      clearErrors("documents");
      setDocumentChecklistError("");
      setValue("documents", nextDocuments, {
        shouldDirty: false,
        shouldValidate: false
      });
      setDocumentChecklistStatus(DOCUMENT_STATUS.READY);
    } catch (error) {
      if (requestId !== documentRequestIdRef.current) {
        return;
      }

      console.error("Error loading material documents:", error);
      setDocumentChecklistError(
        error.response?.data?.message ||
          error.message ||
          "Failed to load documents for the selected materials."
      );
      setDocumentChecklistStatus(DOCUMENT_STATUS.ERROR);
    }
  };

  /* =====================================================
     MATERIAL ROWS
  ===================================================== */

  const handleAddMaterialRow = () => {
    shouldScrollToNewRowRef.current = true;

    append(createEmptyMaterialRow(), {
      shouldFocus: false
    });
  };

  const handleMaterialSelectionChange = (rowIndex, newMaterialCode) => {
    const currentRows = getValues("materialRows") ?? [];
    const currentRow = currentRows[rowIndex];
    const selectedMaterial = materialOptions.find(
      (material) => material.materialCode === newMaterialCode
    );

    if (
      !currentRow ||
      currentRow.materialCode === newMaterialCode ||
      (newMaterialCode && !selectedMaterial)
    ) {
      return;
    }

    const updatedRow = {
      ...createEmptyMaterialRow(),
      materialCode: newMaterialCode,
      materialName: selectedMaterial?.materialName || ""
    };
    const updatedRows = currentRows.map((row, index) =>
      index === rowIndex ? updatedRow : row
    );

    setValue(`materialRows.${rowIndex}`, updatedRow, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: !isEditMode && isSubmitted
    });

    void refreshDocumentsForRows(updatedRows);
  };

  const handleDeleteMaterialRow = (rowIndex) => {
    const currentRows = getValues("materialRows") ?? [];

    if (!currentRows[rowIndex]) {
      return;
    }

    const updatedRows =
      currentRows.length === 1
        ? [createEmptyMaterialRow()]
        : currentRows.filter((_, index) => index !== rowIndex);

    if (currentRows.length === 1) {
      replace(updatedRows);
    } else {
      remove(rowIndex);
    }

    void refreshDocumentsForRows(updatedRows);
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
        alert(response.data?.message || "Failed to process the Excel file.");
        return;
      }

      const items = Array.isArray(response.data.data) ? response.data.data : [];

      if (items.length === 0) {
        alert("No material rows were returned from the Excel file.");
        return;
      }

      const invalidRows = items.filter((item) => item.errorMessage?.trim());

      if (invalidRows.length > 0) {
        const validationMessage = invalidRows
          .map((item) => `Row ${item.rowNumber}: ${item.errorMessage}`)
          .join("\n");

        alert(`The Excel file contains invalid rows:\n${validationMessage}`);
        return;
      }

      const importedRows = items.map((item) => ({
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

      replace(importedRows);
      await refreshDocumentsForRows(importedRows);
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

  const handleDeleteDocument = (index) => {
    setValue(`documents.${index}.file`, null, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false
    });
  };

  /* =====================================================
     SUBMIT
  ===================================================== */

  const saveMaterialReceipt = async (formData, status) => {
    if (isImporting || isSaving || isEditMode) return;

    setSavingAction(status);

    try {
      const { payload, files } = buildMaterialReceiptRequest(formData, status);
      const requestData = new FormData();

      requestData.append("payload", JSON.stringify(payload));
      files.forEach((file) => {
        requestData.append("receiptDocumentFiles[]", file);
      });

      const response = await api.post(
        `${API_BASE_URL}/material-receipt/save`,
        requestData
      );

      if (!response.data?.success) {
        alert(
          response.data?.message ||
            "Failed to save material receipt. Please try again."
        );
        return;
      }

      alert(
        status === "DRAFT"
          ? "Material Receipt saved as draft."
          : "Material Receipt submitted successfully."
      );
      navigate("..", { replace: true, relative: "route" });
    } catch (error) {
      console.error("Error saving material receipt:", error);
      alert(
        error.response?.data?.message ||
          error.message ||
          "Failed to save material receipt. Please try again."
      );
    } finally {
      setSavingAction(null);
    }
  };

  const onSubmit = async (formData) => {
    if (isImporting || isSaving) return;

    if (isEditMode) {
      console.log("Engineer Review:", reviewData);
      alert("Material Receipt updated successfully.");
      navigate(-1);
      return;
    }

    await saveMaterialReceipt(formData, "SUBMITTED");
  };

  /* =====================================================
     SAVE DRAFT
  ===================================================== */

  const handleSaveDraft = async () => {
    if (isImporting || isSaving || isEditMode) return;

    const formData = getValues();
    const hasDraftMaterial = (formData.materialRows ?? []).some((row) =>
      toNullableString(row.materialCode)
    );

    if (!formData.project || !formData.contract || !hasDraftMaterial) {
      alert(
        "Select a project, contract, and at least one material before saving as draft."
      );
      return;
    }

    await saveMaterialReceipt(formData, "DRAFT");
  };

  /* =====================================================
     CANCEL
  ===================================================== */

  const handleCancel = () => {
    navigate(-1);
  };

  const isCreateChecklistUnavailable =
    !isEditMode &&
    hasSelectedMaterials &&
    documentChecklistStatus !== DOCUMENT_STATUS.READY;
  const checklistMessage =
    documentChecklistError || errors.documents?.root?.message;

  const handleFormSubmit = (event) => {
    if (isCreateChecklistUnavailable) {
      event.preventDefault();
      return;
    }

    return handleSubmit(onSubmit)(event);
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
          <form onSubmit={handleFormSubmit}>
            {/* =================================================
                MATERIAL RECEIPT DETAILS
            ================================================= */}

            <section
              className={styles.receiptDetailsSection}
              aria-labelledby="receipt-details-title"
            >
              <h6 id="receipt-details-title" className={styles.sectionHeading}>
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
                    {...register("contract")}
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
                    {...register("supplier")}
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
                    {...register("batchLotNo")}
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
                    {...register("invoiceNo")}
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
                    {...register("dateOfDelivery")}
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
              <h6 id="material-details-title" className={styles.sectionHeading}>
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
                  <small className="text-muted" title={selectedImportFile.name}>
                    Selected: {selectedImportFile.name}
                  </small>
                )}
              </div>

              <div className="row mt-1 mb-2">
                <div
                  ref={materialTableContainerRef}
                  className={`table-responsive dataTable ${
                    materialFields.length > MATERIAL_ROW_SCROLL_THRESHOLD
                      ? styles.scrollableMaterialTable
                      : ""
                  }`}
                >
                  <table
                    className={`table table-bordered ${styles.materialTable}`}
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
                      {materialFields.map((field, index) => {
                        const row =
                          materialRows[index] ??
                          field ??
                          createEmptyMaterialRow();
                        const rowErrors = errors.materialRows?.[index] ?? {};
                        const hasMaterialOption = materialOptions.some(
                          (material) =>
                            material.materialCode === row.materialCode
                        );
                        const unitOptions =
                          row.unit && !MATERIAL_UNIT_OPTIONS.includes(row.unit)
                            ? [...MATERIAL_UNIT_OPTIONS, row.unit]
                            : MATERIAL_UNIT_OPTIONS;

                        return (
                          <tr key={field.id}>
                            <td>{index + 1}</td>
                            <td>
                              <Controller
                                control={control}
                                name={`materialRows.${index}.materialCode`}
                                render={({ field: materialField }) => (
                                  <select
                                    {...materialField}
                                    id={`material-${field.id}`}
                                    value={materialField.value ?? ""}
                                    onChange={(event) =>
                                      handleMaterialSelectionChange(
                                        index,
                                        event.target.value
                                      )
                                    }
                                    className={`form-control ${styles.materialControl} ${
                                      rowErrors.materialCode ? "is-invalid" : ""
                                    }`}
                                    disabled={isImporting}
                                    aria-required={!isEditMode}
                                    aria-invalid={Boolean(
                                      rowErrors.materialCode
                                    )}
                                    aria-describedby={
                                      rowErrors.materialCode
                                        ? `material-${field.id}-error`
                                        : undefined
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
                                )}
                              />
                              <input
                                type="hidden"
                                {...register(
                                  `materialRows.${index}.materialName`
                                )}
                              />
                              {rowErrors.materialCode?.message && (
                                <div
                                  id={`material-${field.id}-error`}
                                  className={`invalid-feedback d-block ${styles.materialValidationError}`}
                                >
                                  {rowErrors.materialCode.message}
                                </div>
                              )}
                            </td>
                            <td>
                              <input
                                type="text"
                                {...register(
                                  `materialRows.${index}.specification`
                                )}
                                className={`form-control ${styles.materialControl}`}
                                placeholder="Enter Specification / Grade"
                                disabled={isImporting || !row.materialCode}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                {...register(`materialRows.${index}.size`)}
                                className={`form-control ${styles.materialControl}`}
                                placeholder="Enter Size / Type"
                                disabled={isImporting || !row.materialCode}
                              />
                            </td>
                            <td>
                              <select
                                id={`unit-${field.id}`}
                                {...register(`materialRows.${index}.unit`)}
                                className={`form-control ${styles.materialControl} ${
                                  rowErrors.unit ? "is-invalid" : ""
                                }`}
                                disabled={isImporting || !row.materialCode}
                                aria-required={!isEditMode}
                                aria-invalid={Boolean(rowErrors.unit)}
                                aria-describedby={
                                  rowErrors.unit
                                    ? `unit-${field.id}-error`
                                    : undefined
                                }
                              >
                                <option value="">Select Unit</option>
                                {unitOptions.map((unit) => (
                                  <option key={unit} value={unit}>
                                    {unit}
                                  </option>
                                ))}
                              </select>
                              {rowErrors.unit?.message && (
                                <div
                                  id={`unit-${field.id}-error`}
                                  className={`invalid-feedback d-block ${styles.materialValidationError}`}
                                >
                                  {rowErrors.unit.message}
                                </div>
                              )}
                            </td>
                            <td>
                              <input
                                id={`quantity-${field.id}`}
                                type="number"
                                step="0.001"
                                {...register(`materialRows.${index}.quantity`)}
                                className={`form-control ${styles.materialControl} ${
                                  rowErrors.quantity ? "is-invalid" : ""
                                }`}
                                placeholder="Enter Quantity"
                                disabled={isImporting || !row.materialCode}
                                aria-required={!isEditMode}
                                aria-invalid={Boolean(rowErrors.quantity)}
                                aria-describedby={
                                  rowErrors.quantity
                                    ? `quantity-${field.id}-error`
                                    : undefined
                                }
                              />
                              {rowErrors.quantity?.message && (
                                <div
                                  id={`quantity-${field.id}-error`}
                                  className={`invalid-feedback d-block ${styles.materialValidationError}`}
                                >
                                  {rowErrors.quantity.message}
                                </div>
                              )}
                            </td>
                            <td>
                              <input
                                type="text"
                                {...register(`materialRows.${index}.remarks`)}
                                className={`form-control ${styles.materialControl}`}
                                placeholder="Enter Remarks"
                                disabled={isImporting || !row.materialCode}
                              />
                            </td>
                            <td className="text-center">
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => handleDeleteMaterialRow(index)}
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

              {errors.materialRows?.root?.message && (
                <div
                  className={`${styles.materialValidationError} mt-2`}
                  role="alert"
                >
                  {errors.materialRows.root.message}
                </div>
              )}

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

                    {checklistMessage && (
                      <div
                        id="document-checklist-error"
                        className={styles.documentValidationError}
                        role="alert"
                      >
                        {checklistMessage}
                      </div>
                    )}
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

                {isLoadingDocuments && (
                  <div
                    className={styles.documentLoadingState}
                    role="status"
                    aria-live="polite"
                  >
                    Updating document checklist...
                  </div>
                )}

                {documentChecklistStatus === DOCUMENT_STATUS.ERROR && (
                  <button
                    type="button"
                    className="btn btn-white"
                    onClick={() =>
                      refreshDocumentsForRows(getValues("materialRows") ?? [])
                    }
                  >
                    Retry
                  </button>
                )}

                {documentChecklistStatus !== DOCUMENT_STATUS.LOADING &&
                  documentChecklistStatus !== DOCUMENT_STATUS.ERROR && (
                    <div className={styles.documentList} role="list">
                      {documents.length === 0 && !isLoadingDocuments ? (
                        <div className={styles.documentEmptyState}>
                          {hasSelectedMaterials
                            ? "No checklist documents are configured for the selected materials."
                            : "Select a material to load its document checklist."}
                        </div>
                      ) : (
                        documents.map((doc, index) => {
                          const displayName = doc.name;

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

                                  {doc.mandatory && (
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
                                      onClick={() =>
                                        handleDeleteDocument(index)
                                      }
                                      aria-label={`Remove ${displayName}`}
                                      title="Remove uploaded document"
                                    >
                                      <FaTrash aria-hidden="true" />
                                    </button>
                                  </>
                                ) : (
                                  <label
                                    className={styles.uploadDocumentButton}
                                  >
                                    <FaPaperclip aria-hidden="true" />

                                    <span className={styles.visuallyHidden}>
                                      Upload {displayName}
                                    </span>

                                    <Controller
                                      control={control}
                                      name={`documents.${index}.file`}
                                      render={({
                                        field: documentFileField
                                      }) => (
                                        <input
                                          type="file"
                                          name={documentFileField.name}
                                          ref={documentFileField.ref}
                                          onBlur={documentFileField.onBlur}
                                          className={styles.visuallyHidden}
                                          aria-required={doc.mandatory}
                                          onChange={(event) =>
                                            documentFileField.onChange(
                                              event.target.files?.[0] ?? null
                                            )
                                          }
                                        />
                                      )}
                                    />
                                  </label>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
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
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSaveDraft}
                    disabled={isImporting || isSaving}
                  >
                    {savingAction === "DRAFT" ? "SAVING..." : "SAVE AS DRAFT"}
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      isImporting || isCreateChecklistUnavailable || isSaving
                    }
                  >
                    {savingAction === "SUBMITTED" ? "SUBMITTING..." : "SUBMIT"}
                  </button>
                </>
              )}

              <button
                type="button"
                className="btn btn-white"
                onClick={handleCancel}
                disabled={isImporting || isSaving}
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
