import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useMutation,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { format, isValid, parse } from "date-fns";
import {
  FaDownload,
  FaFileExcel,
  FaPaperclip,
  FaPlus,
  FaRegFileAlt,
  FaTrash
} from "react-icons/fa";
import { toast } from "react-toastify";
import styles from "./MaterialReceiptsForm.module.css";
import { createMaterialReceiptSchema } from "./MaterialReceiptsForm.schema";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";
import {
  fetchMaterialReceiptDetails,
  getMaterialReceiptDetailsErrorMessage,
  getMaterialReceiptDetailsErrorStatus,
  getMaterialReceiptDetailsQueryKey
} from "../materialReceiptDetails.query";


const ENGINEER_REVIEW_ACTION = {
  FINALIZE: "FINALIZE"
};

const ENGINEER_ITEM_DECISION_API_VALUE = {
  Accepted: "ACCEPTED",
  "Partially Accepted": "PARTIALLY_ACCEPTED",
  Rejected: "REJECTED"
};

const createEmptyMaterialRow = () => ({
  itemId: null,
  materialCode: "",
  materialName: "",
  specification: "",
  size: "",
  unit: "",
  quantity: "",
  remarks: "",
  verifiedQuantity: "",
  engineerDecision: "",
  engineerRemarks: ""
});

const FORM_MODE = {
  CONTRACTOR_CREATE: "CONTRACTOR_CREATE",
  CONTRACTOR_EDIT: "CONTRACTOR_EDIT",
  CONTRACTOR_READ_ONLY: "CONTRACTOR_READ_ONLY",
  ENGINEER_REVIEW: "ENGINEER_REVIEW",
  ENGINEER_READ_ONLY: "ENGINEER_READ_ONLY",
  LOADING: "LOADING",
  UNAVAILABLE: "UNAVAILABLE"
};

const RECEIPT_STATUS = {
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW"
};

const CONTRACTOR_EDITABLE_STATUSES = new Set([
  "Pending",
  "Rejected",
  "Partially Accepted",
  "Draft"
]);

const ENGINEER_DECISIONS = [
  "Accepted",
  "Partially Accepted",
  "Rejected"
];

const buildEngineerDecisionRequest = ({
  receipt,
  formData
}) => {
  const receiptId = toNullableString(receipt?.receiptId);

  if (!receiptId) {
    throw new Error(
      "Receipt details are unavailable. Reopen the receipt."
    );
  }

  const items = formData.materialRows.map((row) => {
    const itemDecision =
      ENGINEER_ITEM_DECISION_API_VALUE[
      row.engineerDecision
      ];

    if (row.itemId == null) {
      throw new Error(
        "A receipt item is missing its item ID. Reopen the receipt."
      );
    }


    return {
      itemId: row.itemId,
      verifiedQuantity: Number(row.verifiedQuantity),
      engineerItemRemarks: toNullableString(
        row.engineerRemarks
      ),
      itemDecision
    };
  });

  return {
    receiptId,
    action: ENGINEER_REVIEW_ACTION.FINALIZE,
    remarks: toNullableString(
      formData.engineerOverallRemarks
    ),
    items
  };
};

const normalizeReceiptStatus = (status) => {
  const normalizedStatus = String(status ?? "")
    .trim()
    .toUpperCase()
    .replaceAll("_", " ");

  if (normalizedStatus === "PENDING REVIEW") {
    return "Pending";
  }

  return normalizedStatus
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const normalizeDocumentType = (value) =>
  String(value ?? "").trim().toLowerCase();

const createPersistedDocument = (document) => {
  const documentName =
    document.docType ?? document.fileName ?? "Document";

  return {
    id: `existing:${document.docId}`,
    documentId: `existing:${document.docId}`,
    checklistDocumentId: null,
    docId: document.docId,
    name: documentName,
    persistedDocType: documentName,
    fileName: document.fileName ?? "",
    downloadUrl: document.downloadUrl ?? "",
    mandatory: false,
    checklist: false,
    file: null,
    existing: true
  };
};

const createChecklistDocument = (item, previousDocument = null) => ({
  id: `checklist:${item.documentId}`,
  documentId: item.documentId,
  checklistDocumentId: item.documentId,
  docId: null,
  name: String(item.documentName ?? "").trim(),
  persistedDocType: "",
  fileName: "",
  downloadUrl: "",
  mandatory: Boolean(item.mandatory),
  checklist: true,
  file: previousDocument?.file ?? null,
  existing: false
});

const normalizeEngineerDecision = (decision) => {
  const normalizedDecision = normalizeReceiptStatus(decision);

  return ENGINEER_DECISIONS.includes(normalizedDecision)
    ? normalizedDecision
    : "";
};

const formatDateForInput = (value, dateFormat) => {
  const parsedDate = parse(value, dateFormat, new Date());

  return isValid(parsedDate) ? format(parsedDate, "yyyy-MM-dd") : "";
};

const normalizeDateForInput = (dateValue) => {
  if (Array.isArray(dateValue) && dateValue.length === 3) {
    const [year, month, day] = dateValue;

    if (
      Number.isInteger(year) &&
      Number.isInteger(month) &&
      Number.isInteger(day)
    ) {
      return formatDateForInput(`${year}-${month}-${day}`, "yyyy-M-d");
    }

    return "";
  }

  const value = String(dateValue ?? "").trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return formatDateForInput(value, "yyyy-MM-dd");
  }

  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value)) {
    return formatDateForInput(value, "d/M/yyyy");
  }

  if (/^\d{1,2}-\d{1,2}-\d{4}$/.test(value)) {
    return formatDateForInput(value, "d-M-yyyy");
  }

  return "";
};

const buildFormDefaults = (receipt = null) => {
  const items = Array.isArray(receipt?.items) ? receipt.items : [];
  const documents = Array.isArray(receipt?.documents)
    ? receipt.documents
    : [];

  return {
    project: receipt?.projectId ?? "",
    section:
      receipt?.sectionId === null || receipt?.sectionId === undefined
        ? ""
        : String(receipt.sectionId),
    contract: receipt?.contractId ?? "",
    workPackage: "",
    supplier: receipt?.sourceSupplier ?? "",
    batchLotNo: receipt?.batchLotNo ?? "",
    invoiceNo: receipt?.invoiceNo ?? "",
    vehicleChallanNo: receipt?.vehicleChallanNo ?? "",
    dateOfDelivery: normalizeDateForInput(receipt?.deliveryDate),
    remarks: receipt?.remarks ?? "",
    materialRows:
      items.length > 0
        ? items.map((item) => ({
          ...createEmptyMaterialRow(),
          itemId: item.itemId ?? null,
          materialCode: item.materialCode ?? item.materialName ?? "",
          materialName: item.materialName ?? "",
          specification: item.gradeSpec ?? "",
          size: item.sizeType ?? "",
          unit: item.unit ?? "",
          quantity:
            item.quantity === null || item.quantity === undefined
              ? ""
              : String(item.quantity),
          remarks: item.remarks ?? "",
          verifiedQuantity:
            item.verifiedQuantity === null ||
              item.verifiedQuantity === undefined
              ? ""
              : String(item.verifiedQuantity),
          engineerDecision: normalizeEngineerDecision(item.itemDecision),
          engineerRemarks: item.engineerItemRemarks ?? ""
        }))
        : [createEmptyMaterialRow()],
    documents: documents.map(createPersistedDocument),
    engineerOverallRemarks: receipt?.engineerRemarks ?? ""
  };
};

const isValidVerifiedQuantity = (row) => {
  const verifiedQuantityText = String(row.verifiedQuantity ?? "").trim();
  const verifiedQuantity = Number(verifiedQuantityText);
  const receivedQuantity = Number(row.quantity);

  return (
    verifiedQuantityText !== "" &&
    Number.isFinite(verifiedQuantity) &&
    verifiedQuantity >= 0 &&
    (!Number.isFinite(receivedQuantity) || verifiedQuantity <= receivedQuantity)
  );
};

const deriveReceiptDecision = (rows) => {
  const isReviewComplete =
    rows.length > 0 &&
    rows.every(
      (row) =>
        isValidVerifiedQuantity(row) &&
        ENGINEER_DECISIONS.includes(row.engineerDecision)
    );

  if (!isReviewComplete) {
    return "Pending";
  }

  if (rows.some((row) => row.engineerDecision === "Rejected")) {
    return "Rejected";
  }

  if (
    rows.some((row) => row.engineerDecision === "Partially Accepted")
  ) {
    return "Partially Accepted";
  }

  return "Accepted";
};

const calculateDecisionCounts = (rows) =>
  ENGINEER_DECISIONS.reduce(
    (counts, decision) => ({
      ...counts,
      [decision]: rows.filter(
        (row) => row.engineerDecision === decision
      ).length
    }),
    {}
  );

const calculateVerifiedQuantitySummary = (rows) => {
  if (rows.length === 0 || !rows.every(isValidVerifiedQuantity)) {
    return "—";
  }

  const units = new Set(
    rows.map((row) => String(row.unit ?? "").trim().toLowerCase())
  );

  if (units.size !== 1 || units.has("")) {
    return "Mixed units";
  }

  const total = rows.reduce(
    (sum, row) => sum + Number(row.verifiedQuantity),
    0
  );

  return `${Number(total.toFixed(3))} ${rows[0].unit}`;
};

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

const parseSectionId = (value) => {
  const sectionId = Number.parseInt(String(value), 10);
  return Number.isFinite(sectionId) ? sectionId : null;
};

const hasSelectedFile = (document) =>
  typeof File === "undefined"
    ? Boolean(document.file)
    : document.file instanceof File;

const buildCompleteItemRequest = (materialRows = []) =>
  materialRows
    .filter((row) => toNullableString(row.materialCode))
    .map((row) => {
      const quantityText = String(row.quantity ?? "").trim();
      const quantity = Number(quantityText);

      return {
        itemId: row.itemId ?? null,
        materialCode: toNullableString(row.materialCode),
        gradeSpec: toNullableString(row.specification),
        sizeType: toNullableString(row.size),
        unit: toNullableString(row.unit),
        quantity: quantityText && Number.isFinite(quantity) ? quantity : null,
        itemBatchLotNo: null,
        remarks: toNullableString(row.remarks)
      };
    });

const buildDocumentRequest = (documents = []) => {
  const payloadDocuments = [];
  const files = [];

  documents.forEach((document) => {
    const isPersisted = document.docId != null;
    const hasNewFile = hasSelectedFile(document);

    if (!isPersisted && !hasNewFile) {
      return;
    }

    payloadDocuments.push({
      docId: isPersisted ? document.docId : null,
      itemId: null,
      docType: toNullableString(
        isPersisted
          ? document.persistedDocType || document.name
          : document.name
      ),
      filePath: null,
      mandatory: Boolean(document.mandatory),
      hasNewFile
    });

    if (hasNewFile) {
      files.push(document.file);
    }
  });

  const expectedFileCount = payloadDocuments.filter(
    (document) => document.docId == null || document.hasNewFile
  ).length;

  if (expectedFileCount !== files.length) {
    throw new Error("Document files could not be mapped correctly.");
  }

  return { documents: payloadDocuments, files };
};

const buildMaterialReceiptRequest = (
  formData,
  status,
  { isEdit = false, receipt = null } = {}
) => {
  const sectionId = parseSectionId(
    isEdit ? receipt?.sectionId : formData.section
  );

  if (sectionId == null) {
    throw new Error("Select a valid section.");
  }

  const receiptId = isEdit ? toNullableString(receipt?.receiptId) : null;
  const projectId = toNullableString(
    isEdit ? receipt?.projectId : formData.project
  );
  const contractId = toNullableString(
    isEdit ? receipt?.contractId : formData.contract
  );

  if (isEdit && !receiptId) {
    throw new Error("Receipt details are unavailable. Reopen the receipt.");
  }

  if (!projectId || !contractId) {
    throw new Error("Project and contract are required.");
  }

  const documentRequest = buildDocumentRequest(formData.documents ?? []);

  return {
    payload: {
      receiptId,
      projectId,
      sectionId,
      contractId,
      vehicleChallanNo: toNullableString(formData.vehicleChallanNo),
      sourceSupplier: toNullableString(formData.supplier),
      batchLotNo: toNullableString(formData.batchLotNo),
      invoiceNo: toNullableString(formData.invoiceNo),
      placeChainage: isEdit
        ? toNullableString(receipt?.placeChainage)
        : null,
      remarks: toNullableString(formData.remarks),
      deliveryDate: toNullableString(formData.dateOfDelivery),
      status,
      items: buildCompleteItemRequest(formData.materialRows ?? []),
      documents: documentRequest.documents
    },
    files: documentRequest.files
  };
};

const mergeChecklistDocuments = (data, previousDocuments = []) => {
  const persistedDocuments = previousDocuments
    .filter((document) => document.docId != null)
    .map((document) => ({
      ...document,
      id: `existing:${document.docId}`,
      documentId: `existing:${document.docId}`,
      checklistDocumentId: null,
      persistedDocType: document.persistedDocType || document.name,
      mandatory: false,
      checklist: false,
      existing: true
    }));
  const pendingDocumentsByChecklistId = new Map(
    previousDocuments
      .filter(
        (document) =>
          document.docId == null && document.checklistDocumentId != null
      )
      .map((document) => [String(document.checklistDocumentId), document])
  );
  const checklistRequirements = new Map();

  (Array.isArray(data) ? data : []).forEach((item) => {
    if (item?.checklist !== true || item.documentId == null) {
      return;
    }

    const documentKey = String(item.documentId);
    const existingRequirement = checklistRequirements.get(documentKey);

    if (existingRequirement) {
      existingRequirement.mandatory =
        existingRequirement.mandatory || Boolean(item.mandatory);
      return;
    }

    checklistRequirements.set(documentKey, { ...item });
  });

  const usedPersistedIndexes = new Set();
  const pendingChecklistDocuments = [];

  checklistRequirements.forEach((item, documentKey) => {
    const requirementName = normalizeDocumentType(item.documentName);
    const persistedIndex = persistedDocuments.findIndex(
      (document, index) =>
        !usedPersistedIndexes.has(index) &&
        normalizeDocumentType(
          document.persistedDocType || document.name
        ) === requirementName
    );

    if (persistedIndex >= 0) {
      usedPersistedIndexes.add(persistedIndex);
      persistedDocuments[persistedIndex] = {
        ...persistedDocuments[persistedIndex],
        checklistDocumentId: item.documentId,
        mandatory: Boolean(item.mandatory),
        checklist: true
      };
      return;
    }

    pendingChecklistDocuments.push(
      createChecklistDocument(
        item,
        pendingDocumentsByChecklistId.get(documentKey)
      )
    );
  });

  return [...persistedDocuments, ...pendingChecklistDocuments];
};

export default function MaterialReceiptsForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isExistingReceipt = Boolean(id);
  /********************** Engineer Review Mutation ********************/
  const engineerDecisionMutation = useMutation({
    mutationFn: async (payload) => {
      const response = await api.post(
        `${API_BASE_URL}/material-receipt/decision`,
        payload
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
          "Failed to submit the material receipt decision."
        );
      }

      return response.data;
    }
  });
  const isSubmittingEngineerDecision =
    engineerDecisionMutation.isPending;
  const receiptDetailsQuery = useQuery({
    queryKey: getMaterialReceiptDetailsQueryKey(id),
    queryFn: ({ signal }) => fetchMaterialReceiptDetails(id, signal),
    enabled: isExistingReceipt,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false
  });
  const receipt = receiptDetailsQuery.data ?? null;
  const [initializedReceiptId, setInitializedReceiptId] = useState(
    isExistingReceipt ? null : "create"
  );
  const isContractor =
    localStorage.getItem("userRoleNameFk") === "Contractor";
  const receiptStatus = normalizeReceiptStatus(receipt?.status);
  const formMode = useMemo(() => {
    if (!isExistingReceipt) {
      return isContractor
        ? FORM_MODE.CONTRACTOR_CREATE
        : FORM_MODE.UNAVAILABLE;
    }

    if (!receipt) {
      return FORM_MODE.LOADING;
    }

    if (isContractor) {
      return CONTRACTOR_EDITABLE_STATUSES.has(receiptStatus)
        ? FORM_MODE.CONTRACTOR_EDIT
        : FORM_MODE.CONTRACTOR_READ_ONLY;
    }

    return receiptStatus === "Pending"
      ? FORM_MODE.ENGINEER_REVIEW
      : FORM_MODE.ENGINEER_READ_ONLY;
  }, [isContractor, isExistingReceipt, receipt, receiptStatus]);
  const isContractorCreateMode =
    formMode === FORM_MODE.CONTRACTOR_CREATE;
  const isContractorEditMode =
    formMode === FORM_MODE.CONTRACTOR_EDIT;
  const isContractorFormMode =
    isContractorCreateMode || isContractorEditMode;
  const isEngineerView =
    formMode === FORM_MODE.ENGINEER_REVIEW ||
    formMode === FORM_MODE.ENGINEER_READ_ONLY;
  const isEngineerReviewMode =
    formMode === FORM_MODE.ENGINEER_REVIEW;
  const isReadOnlyMode =
    formMode === FORM_MODE.CONTRACTOR_READ_ONLY ||
    formMode === FORM_MODE.ENGINEER_READ_ONLY;
  const receiptFieldsReadOnly = isEngineerView || isReadOnlyMode;
  const initialFormValues = useMemo(
    () => buildFormDefaults(receipt),
    [receipt]
  );
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materialOptions, setMaterialOptions] = useState([]);
  const [selectedImportFile, setSelectedImportFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [savingAction, setSavingAction] = useState(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState(null);
  const importFileInputRef = useRef(null);
  const materialTableContainerRef = useRef(null);
  const shouldScrollToNewRowRef = useRef(false);
  const documentRequestIdRef = useRef(0);
  const initializedChecklistReceiptIdRef = useRef(null);
  const validationSchema = useMemo(
    () => createMaterialReceiptSchema(formMode),
    [formMode]
  );

  /* =====================================================
     FORM DATA
  ===================================================== */

  const {
    control,
    register,
    handleSubmit,
    reset,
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
    defaultValues: initialFormValues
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
  const engineerOverallRemarks = watch("engineerOverallRemarks") ?? "";
  const isSaving = savingAction !== null;

  /* =====================================================
     DOCUMENTS
  ===================================================== */

  const watchedDocuments = useWatch({
    control,
    name: "documents",
    defaultValue: []
  });
  const documents = useMemo(
    () => watchedDocuments ?? [],
    [watchedDocuments]
  );
  const [documentChecklistStatus, setDocumentChecklistStatus] = useState(
    DOCUMENT_STATUS.IDLE
  );
  const [documentChecklistError, setDocumentChecklistError] = useState("");
  const isLoadingDocuments =
    documentChecklistStatus === DOCUMENT_STATUS.LOADING;
  const isFormMutating = isImporting || isSaving || isLoadingDocuments;

  const derivedReceiptDecision = deriveReceiptDecision(materialRows);
  const finalReceiptDecision =
    isEngineerView && !isEngineerReviewMode && receiptStatus
      ? receiptStatus
      : derivedReceiptDecision;
  const decisionCounts = calculateDecisionCounts(materialRows);
  const verifiedQuantitySummary =
    calculateVerifiedQuantitySummary(materialRows);
  const isEngineerReviewComplete =
    finalReceiptDecision !== "Pending";
  const isOverallRemarksMissing =
    isEngineerReviewMode &&
    finalReceiptDecision === "Rejected" &&
    !engineerOverallRemarks.trim();

  useEffect(() => {
    if (
      isEngineerReviewMode &&
      finalReceiptDecision !== "Rejected"
    ) {
      clearErrors("engineerOverallRemarks");
    }
  }, [clearErrors, finalReceiptDecision, isEngineerReviewMode]);

  useEffect(() => {
    if (!isExistingReceipt) {
      if (initializedReceiptId !== "create") {
        reset(buildFormDefaults());
        setInitializedReceiptId("create");
      }
      return;
    }

    if (!receipt || initializedReceiptId === id) {
      return;
    }

    reset(initialFormValues);
    setInitializedReceiptId(id);
  }, [
    id,
    initialFormValues,
    initializedReceiptId,
    isExistingReceipt,
    receipt,
    reset
  ]);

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
    if (isContractorFormMode && isSubmitted) {
      void trigger("materialRows");
    }
  }, [isContractorFormMode, isSubmitted, materialRows, trigger]);

  useEffect(() => {
    if (
      isContractorFormMode &&
      isSubmitted &&
      documentChecklistStatus === DOCUMENT_STATUS.READY
    ) {
      void trigger("documents");
    }
  }, [
    documents,
    documentChecklistStatus,
    isContractorFormMode,
    isSubmitted,
    trigger
  ]);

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

  const refreshDocumentsForRows = useCallback(async (rows) => {
    const uniqueMaterialNames = getUniqueMaterialNames(rows);
    const requestId = ++documentRequestIdRef.current;

    if (uniqueMaterialNames.length === 0) {
      const persistedDocuments = (getValues("documents") ?? []).filter(
        (document) => document.docId != null
      );

      setValue("documents", persistedDocuments, {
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
      const nextDocuments = mergeChecklistDocuments(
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
  }, [clearErrors, getValues, setValue]);

  useEffect(() => {
    if (
      !isContractorEditMode ||
      !receipt ||
      initializedReceiptId !== id ||
      initializedChecklistReceiptIdRef.current === id
    ) {
      return;
    }

    initializedChecklistReceiptIdRef.current = id;
    void refreshDocumentsForRows(initialFormValues.materialRows);
  }, [
    id,
    initialFormValues.materialRows,
    initializedReceiptId,
    isContractorEditMode,
    receipt,
    refreshDocumentsForRows
  ]);

  /* =====================================================
     MATERIAL ROWS
  ===================================================== */

  const handleAddMaterialRow = () => {
    if (isFormMutating || isReadOnlyMode) {
      return;
    }

    shouldScrollToNewRowRef.current = true;

    append(createEmptyMaterialRow(), {
      shouldFocus: false
    });
  };

  const handleMaterialSelectionChange = (rowIndex, newMaterialCode) => {
    if (isFormMutating || isReadOnlyMode) {
      return;
    }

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
      shouldValidate: isContractorFormMode && isSubmitted
    });

    void refreshDocumentsForRows(updatedRows);
  };

  const handleDeleteMaterialRow = (rowIndex) => {
    if (isFormMutating || isReadOnlyMode) {
      return;
    }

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

    if (!isContractorCreateMode || isImporting || isSaving) {
      input.value = "";
      return;
    }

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
        ...createEmptyMaterialRow(),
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
    if (isFormMutating) {
      return;
    }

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

  const handleDocumentFileChange = (index, file, shouldValidate = true) => {
    if (isSaving || isLoadingDocuments || isReadOnlyMode) {
      return;
    }

    setValue(`documents.${index}.file`, file, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate
    });
  };

  const handleDownloadDocument = async (receiptDocument) => {
    if (
      !receiptDocument?.downloadUrl ||
      downloadingDocumentId !== null ||
      isSaving ||
      isLoadingDocuments
    ) {
      return;
    }

    const documentId = String(
      receiptDocument.docId ??
      receiptDocument.documentId ??
      receiptDocument.id
    );
    const downloadUrl = /^https?:\/\//i.test(receiptDocument.downloadUrl)
      ? receiptDocument.downloadUrl
      : `${API_BASE_URL.replace(/\/+$/, "")}/${receiptDocument.downloadUrl.replace(/^\/+/, "")}`;

    setDownloadingDocumentId(documentId);

    try {
      const response = await api.get(downloadUrl, {
        responseType: "blob"
      });
      const objectUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download =
        receiptDocument.fileName || receiptDocument.name || "document";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error("Error downloading material receipt document:", error);
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to download the document. Please try again."
      );
    } finally {
      setDownloadingDocumentId(null);
    }
  };

  /* =====================================================
     SUBMIT
  ===================================================== */

  const saveMaterialReceipt = async (formData, status) => {
    if (isImporting || isSaving || !isContractorFormMode) return;

    try {
      const { payload, files } = buildMaterialReceiptRequest(formData, status, {
        isEdit: isContractorEditMode,
        receipt
      });
      const requestData = new FormData();

      setSavingAction(status);
      requestData.append("payload", JSON.stringify(payload));
      files.forEach((file) => {
        requestData.append("receiptDocumentFiles[]", file);
      });

      const response = await api.post(
        `${API_BASE_URL}/material-receipt/save`,
        requestData
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to save material receipt."
        );
      }

      toast.success(
        status === RECEIPT_STATUS.DRAFT
          ? "Material Receipt saved as draft."
          : "Material Receipt submitted successfully."
      );

      if (isContractorEditMode) {
        queryClient.removeQueries({
          queryKey: getMaterialReceiptDetailsQueryKey(id),
          exact: true
        });
      }

      navigate("..", { replace: true, relative: "route" });
    } catch (error) {
      console.error("Error saving material receipt:", error);
      toast.error(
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

    if (isEngineerReviewMode) {
      await submitEngineerDecision(formData);
      return;
    }

    if (!isContractorFormMode) return;

    await saveMaterialReceipt(formData, RECEIPT_STATUS.PENDING_REVIEW);
  };

  /* =====================================================
     SAVE DRAFT
  ===================================================== */

  const handleSaveDraft = async () => {
    if (isImporting || isSaving) return;

    if (!isContractorFormMode) return;

    const formData = getValues();
    const effectiveProjectId = isContractorEditMode
      ? receipt?.projectId
      : formData.project;
    const effectiveSectionId = parseSectionId(
      isContractorEditMode ? receipt?.sectionId : formData.section
    );
    const effectiveContractId = isContractorEditMode
      ? receipt?.contractId
      : formData.contract;
    const hasDraftMaterial = (formData.materialRows ?? []).some((row) =>
      toNullableString(row.materialCode)
    );

    if (
      !effectiveProjectId ||
      effectiveSectionId == null ||
      !effectiveContractId ||
      !hasDraftMaterial
    ) {
      toast.error(
        "Select a project, section, contract, and at least one material before saving as draft."
      );
      return;
    }

    await saveMaterialReceipt(formData, RECEIPT_STATUS.DRAFT);
  };

  /* =====================================================
     CANCEL
  ===================================================== */

  const handleCancel = () => {
    navigate("..", { replace: true, relative: "route" });
  };

  const isContractorChecklistUnavailable =
    isContractorFormMode &&
    hasSelectedMaterials &&
    documentChecklistStatus !== DOCUMENT_STATUS.READY;
  const checklistMessage =
    documentChecklistError || errors.documents?.root?.message;

  const handleFormSubmit = (event) => {
    if (isContractorChecklistUnavailable) {
      event.preventDefault();
      return;
    }

    return handleSubmit(onSubmit)(event);
  };

  const submitEngineerDecision = async (formData) => {
    if (
      !isEngineerReviewMode ||
      isSubmittingEngineerDecision
    ) {
      return;
    }

    let payload;

    try {
      payload = buildEngineerDecisionRequest({
        receipt,
        formData
      });
    } catch (error) {
      toast.error(error.message);
      return;
    }

    try {
      await engineerDecisionMutation.mutateAsync(payload);

      toast.success(
        "Material receipt decision submitted successfully."
      );

      queryClient.removeQueries({
        queryKey:
          getMaterialReceiptDetailsQueryKey(id),
        exact: true
      });

      navigate("..", {
        replace: true,
        relative: "route"
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to submit the material receipt decision."
      );
    }
  };

  const receiptDetailsErrorStatus = getMaterialReceiptDetailsErrorStatus(
    receiptDetailsQuery.error
  );
  const receiptDetailsErrorMessage = getMaterialReceiptDetailsErrorMessage(
    receiptDetailsQuery.error
  );
  const isNonRetryableDetailsError =
    receiptDetailsErrorStatus === 403 || receiptDetailsErrorStatus === 404;
  const isReceiptFormInitialized =
    !isExistingReceipt || initializedReceiptId === id;

  const formTitle = (() => {
    switch (formMode) {
      case FORM_MODE.CONTRACTOR_CREATE:
        return "Material Receipt Form";
      case FORM_MODE.CONTRACTOR_EDIT:
        return "Edit Material Receipt";
      case FORM_MODE.ENGINEER_REVIEW:
        return "Engineer Review — Material Receipt";
      default:
        return "Material Receipt";
    }
  })();

  if (
    isExistingReceipt &&
    (receiptDetailsQuery.isPending ||
      (receiptDetailsQuery.isSuccess && !isReceiptFormInitialized) ||
      receiptDetailsErrorStatus === 401)
  ) {
    return (
      <div className={`${styles.container} container-padding`}>
        <div className="card">
          <div className={styles.detailsLoadingState}>
            <div className={styles.detailsSpinner} role="status">
              <span className={styles.visuallyHidden}>
                Loading material receipt details
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isExistingReceipt && receiptDetailsQuery.isError) {
    return (
      <div className={`${styles.container} container-padding`}>
        <div className={`card ${styles.detailsErrorState}`}>
          <h2>Unable to open material receipt</h2>
          <p role="alert">{receiptDetailsErrorMessage}</p>
          <div className={styles.detailsErrorActions}>
            {!isNonRetryableDetailsError && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => receiptDetailsQuery.refetch()}
                disabled={receiptDetailsQuery.isFetching}
              >
                {receiptDetailsQuery.isFetching ? "Retrying..." : "Retry"}
              </button>
            )}
            <button
              type="button"
              className="btn btn-white"
              onClick={() =>
                navigate("..", { replace: true, relative: "route" })
              }
              disabled={receiptDetailsQuery.isFetching}
            >
              Back to Material Receipts
            </button>
          </div>
        </div>
      </div>
    );
  }

  // if (formMode === FORM_MODE.UNAVAILABLE) {
  //   return (
  //     <div className={`${styles.container} container-padding`}>
  //       <div className={`card ${styles.unavailableState}`}>
  //         <h2>Please</h2>
  //         <p>
  //           Return to the Material Receipts list and reopen the receipt to
  //           continue.
  //         </p>
  //         <button
  //           type="button"
  //           className="btn btn-primary"
  //           onClick={() =>
  //             navigate("..", { replace: true, relative: "route" })
  //           }
  //         >
  //           Back to Material Receipts
  //         </button>
  //       </div>
  //     </div>
  //   );
  // }

  return (
    <div className={`${styles.container} container-padding`}>
      <div className="card">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {formTitle}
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

                  <Controller
                    control={control}
                    name="project"
                    render={({ field }) => (
                      <select
                        {...field}
                        value={field.value ?? ""}
                        onChange={(event) => {
                          field.onChange(event);
                          setValue("section", "");
                          setValue("contract", "");
                        }}
                        className="form-control"
                        disabled={
                          !isContractorCreateMode ||
                          !projectOptions.length ||
                          isFormMutating
                        }
                      >
                        <option value="">Select Project</option>
                        {receipt?.projectId &&
                          !projectOptions.some(
                            (option) =>
                              String(option.projectIdFk) ===
                              String(receipt.projectId)
                          ) && (
                            <option value={receipt.projectId}>
                              {`${receipt.projectId}- ${receipt.projectName || receipt.projectId}`}
                            </option>
                          )}
                        {projectOptions.map((opt) => (
                          <option
                            value={opt.projectIdFk}
                            key={opt.projectIdFk}
                          >{`${opt.projectIdFk}- ${opt.projectName}`}</option>
                        ))}
                      </select>
                    )}
                  />
                  {errors.project && (
                    <span className="red">{errors.project.message}</span>
                  )}
                </div>

                {/* SECTION */}

                <div className="form-field">
                  <label>Section</label>

                  <Controller
                    control={control}
                    name="section"
                    render={({ field }) => (
                      <select
                        {...field}
                        value={field.value ?? ""}
                        className="form-control"
                        disabled={
                          isExistingReceipt ||
                          receiptFieldsReadOnly ||
                          !selectedProject ||
                          isFormMutating
                        }
                      >
                        <option value="">Select Section</option>
                        {receipt?.sectionId != null &&
                          !sectionOptions.some(
                            (option) =>
                              String(option.section_id) ===
                              String(receipt.sectionId)
                          ) && (
                            <option value={String(receipt.sectionId)}>
                              {`${receipt.sectionId}- ${receipt.sectionName || receipt.sectionId}`}
                            </option>
                          )}
                        {sectionOptions.map((opt) => (
                          <option value={opt.section_id} key={opt.section_id}>
                            {`${opt.section_id}- ${opt.section_name}`}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>

                {/* CONTRACT */}

                <div className="form-field">
                  <label>
                    Contract <span className="red">*</span>
                  </label>

                  <Controller
                    control={control}
                    name="contract"
                    render={({ field }) => (
                      <select
                        {...field}
                        value={field.value ?? ""}
                        className="form-control"
                        disabled={
                          isExistingReceipt ||
                          receiptFieldsReadOnly ||
                          !selectedProject ||
                          isFormMutating
                        }
                      >
                        <option value="">Select Contract</option>
                        {receipt?.contractId &&
                          !contractOptions.some(
                            (option) =>
                              String(option.id) === String(receipt.contractId)
                          ) && (
                            <option value={receipt.contractId}>
                              {`${receipt.contractId}- ${receipt.contractShortName || receipt.contractId}`}
                            </option>
                          )}
                        {contractOptions.map((opt) => (
                          <option value={opt.id} key={opt.id}>
                            {`${opt.id}- ${opt.name}`}
                          </option>
                        ))}
                      </select>
                    )}
                  />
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
                    disabled={receiptFieldsReadOnly || isFormMutating}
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
                    disabled={receiptFieldsReadOnly || isFormMutating}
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
                    disabled={receiptFieldsReadOnly || isFormMutating}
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
                    disabled={receiptFieldsReadOnly || isFormMutating}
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
                    max={format(new Date(), "yyyy-MM-dd")}
                    disabled={receiptFieldsReadOnly || isFormMutating}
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
                    disabled={receiptFieldsReadOnly || isFormMutating}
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

              {!isEngineerView && !isReadOnlyMode && (
                <div className={styles.materialActions}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddMaterialRow}
                    disabled={isFormMutating}
                  >
                    <FaPlus size={10} />
                    <span>Add Item</span>
                  </button>

                  {isContractorCreateMode && (
                    <>
                      <button
                        type="button"
                        className="btn btn-white"
                        onClick={() => importFileInputRef.current?.click()}
                        disabled={isFormMutating}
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
                        disabled={isFormMutating}
                        hidden
                      />
                    </>
                  )}

                  <button
                    type="button"
                    className="btn btn-white"
                    onClick={handleDownloadTemplate}
                    disabled={isFormMutating}
                  >
                    <FaDownload size={11} />
                    <span>Download Template</span>
                  </button>

                  {isContractorCreateMode && selectedImportFile && (
                    <small className="text-muted" title={selectedImportFile.name}>
                      Selected: {selectedImportFile.name}
                    </small>
                  )}
                </div>
              )}

              <div className="row mt-1 mb-2">
                <div
                  ref={materialTableContainerRef}
                  className={`table-responsive dataTable ${materialFields.length > MATERIAL_ROW_SCROLL_THRESHOLD
                    ? styles.scrollableMaterialTable
                    : ""
                    }`}
                >
                  <table
                    className={`table table-bordered ${styles.materialTable}`}
                  >
                    <thead className="table-light">
                      {isEngineerView ? (
                        <tr>
                          <th className={styles.serialColumn}>Sr. No.</th>
                          <th>Material</th>
                          <th>Specification / Grade</th>
                          <th>Size / Type</th>
                          <th className={styles.quantityColumn}>Qty Received</th>
                          <th className={styles.unitColumn}>Unit</th>
                          <th className={styles.quantityColumn}>
                            Qty Verified <span className="red">*</span>
                          </th>
                          <th className={styles.decisionColumn}>
                            Decision <span className="red">*</span>
                          </th>
                          <th>Remarks (Item Wise)</th>
                        </tr>
                      ) : (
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
                          {isContractorEditMode &&
                            <>
                              <th className={styles.decisionColumn}>
                                Engr's Decision <span className="red"></span>
                              </th>
                              <th>Engr's Remarks (Item Wise)</th>
                            </>
                          }
                          <th className={styles.actionColumn}>Action</th>
                        </tr>
                      )}
                    </thead>

                    <tbody>
                      {materialFields.map((field, index) => {
                        const row =
                          materialRows[index] ??
                          field ??
                          createEmptyMaterialRow();
                        const rowErrors = errors.materialRows?.[index] ?? {};
                        const isExistingMaterialRow =
                          isContractorEditMode && row.itemId != null;
                        const hasMaterialOption = materialOptions.some(
                          (material) =>
                            material.materialCode === row.materialCode
                        );
                        const unitOptions =
                          row.unit && !MATERIAL_UNIT_OPTIONS.includes(row.unit)
                            ? [...MATERIAL_UNIT_OPTIONS, row.unit]
                            : MATERIAL_UNIT_OPTIONS;

                        if (isEngineerView) {
                          const verifiedQuantityError =
                            rowErrors.verifiedQuantity?.message;
                          const decisionError =
                            rowErrors.engineerDecision?.message;

                          return (
                            <tr key={field.id}>
                              <td>{index + 1}</td>
                              <td className={styles.readOnlyMaterialValue}>
                                {row.materialName || row.materialCode || "—"}
                              </td>
                              <td className={styles.readOnlyMaterialValue}>
                                {row.specification || "—"}
                              </td>
                              <td className={styles.readOnlyMaterialValue}>
                                {row.size || "—"}
                              </td>
                              <td className={styles.readOnlyMaterialValue}>
                                {row.quantity || "—"}
                              </td>
                              <td className={styles.readOnlyMaterialValue}>
                                {row.unit || "—"}
                              </td>
                              <td>
                                <input
                                  id={`verified-quantity-${field.id}`}
                                  type="number"
                                  min="0"
                                  max={row.quantity || undefined}
                                  step="0.001"
                                  {...register(
                                    `materialRows.${index}.verifiedQuantity`
                                  )}
                                  className={`form-control ${styles.materialControl} ${verifiedQuantityError ? "is-invalid" : ""
                                    }`}
                                  placeholder="Enter quantity"
                                  disabled={!isEngineerReviewMode || isSubmittingEngineerDecision}
                                  aria-required="true"
                                  aria-invalid={Boolean(verifiedQuantityError)}
                                  aria-describedby={
                                    verifiedQuantityError
                                      ? `verified-quantity-${field.id}-error`
                                      : undefined
                                  }
                                />
                                {verifiedQuantityError && (
                                  <div
                                    id={`verified-quantity-${field.id}-error`}
                                    className={`invalid-feedback d-block ${styles.materialValidationError}`}
                                  >
                                    {verifiedQuantityError}
                                  </div>
                                )}
                              </td>
                              <td>
                                <select
                                  id={`engineer-decision-${field.id}`}
                                  {...register(
                                    `materialRows.${index}.engineerDecision`
                                  )}
                                  className={`form-control ${styles.materialControl} ${decisionError ? "is-invalid" : ""
                                    }`}
                                  disabled={!isEngineerReviewMode || isSubmittingEngineerDecision}
                                  aria-required="true"
                                  aria-invalid={Boolean(decisionError)}
                                  aria-describedby={
                                    decisionError
                                      ? `engineer-decision-${field.id}-error`
                                      : undefined
                                  }
                                >
                                  <option value="">Select Decision</option>
                                  {ENGINEER_DECISIONS.map((decision) => (
                                    <option key={decision} value={decision}>
                                      {decision}
                                    </option>
                                  ))}
                                </select>
                                {decisionError && (
                                  <div
                                    id={`engineer-decision-${field.id}-error`}
                                    className={`invalid-feedback d-block ${styles.materialValidationError}`}
                                  >
                                    {decisionError}
                                  </div>
                                )}
                              </td>
                              <td>
                                <input
                                  type="text"
                                  {...register(
                                    `materialRows.${index}.engineerRemarks`
                                  )}
                                  className={`form-control ${styles.materialControl}`}
                                  placeholder="Enter remarks (optional)"
                                  disabled={!isEngineerReviewMode || isSubmittingEngineerDecision}
                                  aria-label={`Item ${index + 1} engineer remarks`}
                                />
                              </td>
                            </tr>
                          );
                        }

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
                                    className={`form-control ${styles.materialControl} ${rowErrors.materialCode ? "is-invalid" : ""
                                      }`}
                                    disabled={
                                      isFormMutating ||
                                      isReadOnlyMode ||
                                      isExistingMaterialRow
                                    }
                                    aria-required={isContractorFormMode}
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
                                disabled={
                                  isFormMutating || isReadOnlyMode || !row.materialCode || row.engineerDecision === "Accepted"
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                {...register(`materialRows.${index}.size`)}
                                className={`form-control ${styles.materialControl}`}
                                placeholder="Enter Size / Type"
                                disabled={
                                  isFormMutating || isReadOnlyMode || !row.materialCode || row.engineerDecision === "Accepted"
                                }
                              />
                            </td>
                            <td>
                              <select
                                id={`unit-${field.id}`}
                                {...register(`materialRows.${index}.unit`)}
                                className={`form-control ${styles.materialControl} ${rowErrors.unit ? "is-invalid" : ""
                                  }`}
                                disabled={
                                  isFormMutating || isReadOnlyMode || !row.materialCode || row.engineerDecision === "Accepted"
                                }
                                aria-required={isContractorFormMode}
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
                                className={`form-control ${styles.materialControl} ${rowErrors.quantity ? "is-invalid" : ""
                                  }`}
                                placeholder="Enter Quantity"
                                disabled={
                                  isFormMutating || isReadOnlyMode || !row.materialCode || row.engineerDecision === "Accepted"
                                }
                                aria-required={isContractorFormMode}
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
                                disabled={
                                  isFormMutating || isReadOnlyMode || !row.materialCode || row.engineerDecision === "Accepted"
                                }
                              />
                            </td>
                            {isContractorEditMode &&
                              <>
                                <td>
                                  <select
                                    id={`engineer-decision-${field.id}`}
                                    className={`form-control ${styles.materialControl}`}
                                    value={row.engineerDecision}
                                    disabled
                                  >
                                    <option value="">Engr's Decision</option>
                                    {ENGINEER_DECISIONS.map((decision) => (
                                      <option key={decision} value={decision}>
                                        {decision}
                                      </option>
                                    ))}
                                  </select>

                                </td>
                                <td>
                                  <input
                                    type="text"
                                    className={`form-control ${styles.materialControl}`}
                                    placeholder="Engr's remarks"
                                    value={row.engineerRemarks}
                                    disabled
                                    aria-label={`Item ${index + 1} engineer remarks`}
                                  />
                                </td>
                              </>
                            }
                            <td className="text-center">
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => handleDeleteMaterialRow(index)}
                                disabled={isFormMutating || isReadOnlyMode}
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
                      {isEngineerView ? (
                        <tr className={styles.totalRow}>
                          <td colSpan="6" className="text-end">
                            Total Verified Quantity
                          </td>
                          <td>{verifiedQuantitySummary}</td>
                          <td colSpan="2"></td>
                        </tr>
                      ) : (
                        <tr className={styles.totalRow}>
                          <td colSpan="5" className="text-end">
                            Total Quantity (All Items)
                          </td>
                          <td>{totalQuantity}</td>
                          <td colSpan="2"></td>
                        </tr>
                      )}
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
                    disabled={isFormMutating}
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
                          const displayedFileName =
                            doc.file?.name || doc.fileName;
                          const isUploaded = Boolean(
                            doc.file || doc.downloadUrl
                          );
                          const documentId = String(
                            doc.docId ?? doc.documentId ?? doc.id
                          );
                          const isDownloading =
                            downloadingDocumentId === documentId;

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

                                {displayedFileName && (
                                  <div
                                    className={styles.documentFileName}
                                    title={displayedFileName}
                                  >
                                    {displayedFileName}
                                  </div>
                                )}
                              </div>

                              <div className={styles.documentActions}>
                                {isUploaded ? (
                                  <>
                                    <span className={styles.documentStatus}>
                                      <span className={styles.legendItem}>
                                        <FaPaperclip
                                          className={styles.uploadedIcon}
                                          aria-hidden="true"
                                        />
                                        Uploaded
                                      </span>
                                    </span>

                                    {doc.downloadUrl && (
                                      <button
                                        type="button"
                                        className={styles.downloadDocumentButton}
                                        onClick={() =>
                                          handleDownloadDocument(doc)
                                        }
                                        disabled={
                                          downloadingDocumentId !== null ||
                                          isFormMutating
                                        }
                                        aria-label={`Download ${doc.fileName || displayName}`}
                                        title={
                                          isDownloading
                                            ? "Downloading document"
                                            : `Download ${doc.fileName || displayName}`
                                        }
                                      >
                                        <FaDownload aria-hidden="true" />
                                      </button>
                                    )}

                                    {!receiptFieldsReadOnly &&
                                      doc.docId != null && (
                                        <label
                                          className={`${styles.uploadDocumentButton} ${isFormMutating
                                            ? styles.documentActionDisabled
                                            : ""
                                            }`}
                                          title="Replace document"
                                          aria-disabled={isFormMutating}
                                        >
                                          <FaPaperclip aria-hidden="true" />
                                          <span className={styles.visuallyHidden}>
                                            Replace {displayName}
                                          </span>
                                          <Controller
                                            control={control}
                                            name={`documents.${index}.file`}
                                            render={({ field: documentFileField }) => (
                                              <input
                                                type="file"
                                                name={documentFileField.name}
                                                ref={documentFileField.ref}
                                                onBlur={documentFileField.onBlur}
                                                className={styles.visuallyHidden}
                                                disabled={isFormMutating}
                                                onChange={(event) =>
                                                  handleDocumentFileChange(
                                                    index,
                                                    event.target.files?.[0] ?? null
                                                  )
                                                }
                                              />
                                            )}
                                          />
                                        </label>
                                      )}

                                    {doc.file && !receiptFieldsReadOnly && (
                                      <button
                                        type="button"
                                        className={styles.removeDocumentButton}
                                        onClick={() =>
                                          handleDocumentFileChange(index, null)
                                        }
                                        disabled={isFormMutating}
                                        aria-label={`${doc.docId != null ? "Undo replacement for" : "Remove"} ${displayName}`}
                                        title={
                                          doc.docId != null
                                            ? "Undo replacement"
                                            : "Remove uploaded document"
                                        }
                                      >
                                        <FaTrash aria-hidden="true" />
                                      </button>
                                    )}
                                  </>
                                ) : receiptFieldsReadOnly ? (
                                  <span className={styles.documentStatus}>
                                    <FaPaperclip
                                      className={styles.notUploadedIcon}
                                      aria-hidden="true"
                                    />
                                    <span className={styles.visuallyHidden}>
                                      Not uploaded
                                    </span>
                                  </span>
                                ) : (
                                  <label
                                    className={`${styles.uploadDocumentButton} ${isFormMutating
                                      ? styles.documentActionDisabled
                                      : ""
                                      }`}
                                    aria-disabled={isFormMutating}
                                  >
                                    <span className={styles.legendItem}>
                                      <FaPaperclip
                                        className={styles.notUploadedIcon}
                                        aria-hidden="true"
                                      />
                                      Not Uploaded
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
                                          disabled={isFormMutating}
                                          onChange={(event) =>
                                            handleDocumentFileChange(
                                              index,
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
                ENGINEER REVIEW
            ================================================= */}

            {isEngineerView && (
              <section
                className={styles.engineerReviewSection}
                aria-labelledby="engineer-review-title"
              >
                <h6
                  id="engineer-review-title"
                  className={styles.sectionHeading}
                >
                  Engineer Review
                </h6>

                <div className={styles.engineerReviewGrid}>
                  <div className={styles.overallRemarksField}>
                    <label htmlFor="engineer-overall-remarks">
                      Overall Remarks
                      {finalReceiptDecision === "Rejected" && (
                        <span className="red">*</span>
                      )}
                    </label>
                    <textarea
                      id="engineer-overall-remarks"
                      {...register("engineerOverallRemarks")}
                      className={`form-control ${errors.engineerOverallRemarks || isOverallRemarksMissing
                        ? "is-invalid"
                        : ""
                        }`}
                      placeholder="Enter overall engineer remarks"
                      rows="5"
                      disabled={!isEngineerReviewMode || isSubmittingEngineerDecision}
                      aria-required={finalReceiptDecision === "Rejected"}
                      aria-invalid={Boolean(
                        errors.engineerOverallRemarks || isOverallRemarksMissing
                      )}
                      aria-describedby={
                        errors.engineerOverallRemarks || isOverallRemarksMissing
                          ? "engineer-overall-remarks-error"
                          : undefined
                      }
                    />
                    {(errors.engineerOverallRemarks?.message ||
                      isOverallRemarksMissing) && (
                        <div
                          id="engineer-overall-remarks-error"
                          className={styles.reviewValidationError}
                          role="alert"
                        >
                          {errors.engineerOverallRemarks?.message ||
                            "Overall remarks are required for a rejected receipt."}
                        </div>
                      )}
                  </div>

                  <div
                    className={styles.decisionSummary}
                    aria-live="polite"
                  >
                    <span className={styles.summaryLabel}>
                      Final Receipt Decision
                    </span>
                    <strong
                      className={`${styles.finalDecision} ${finalReceiptDecision === "Accepted"
                        ? styles.finalDecisionAccepted
                        : finalReceiptDecision === "Rejected"
                          ? styles.finalDecisionRejected
                          : finalReceiptDecision === "Partially Accepted"
                            ? styles.finalDecisionPartial
                            : styles.finalDecisionPending
                        }`}
                    >
                      {finalReceiptDecision}
                    </strong>

                    <dl className={styles.decisionCounts}>
                      <div>
                        <dt>Accepted Items</dt>
                        <dd>{decisionCounts.Accepted}</dd>
                      </div>
                      <div>
                        <dt>Partially Accepted Items</dt>
                        <dd>{decisionCounts["Partially Accepted"]}</dd>
                      </div>
                      <div>
                        <dt>Rejected Items</dt>
                        <dd>{decisionCounts.Rejected}</dd>
                      </div>
                      <div>
                        <dt>Total Verified Quantity</dt>
                        <dd>{verifiedQuantitySummary}</dd>
                      </div>
                    </dl>

                    {!isEngineerReviewComplete && isEngineerReviewMode && (
                      <p className={styles.pendingReviewHint}>
                        Complete the verified quantity and decision for every
                        material item to submit the review.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* =================================================
                BUTTONS
            ================================================= */}

            <div className="form-post-buttons">
              {isEngineerReviewMode && (
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    isSubmittingEngineerDecision || !isEngineerReviewComplete || isOverallRemarksMissing
                  }
                >
                  {isSubmittingEngineerDecision ? 'Submitting' : 'Submit Decision'}
                </button>
              )}

              {(isContractorCreateMode || isContractorEditMode) && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSaveDraft}
                    disabled={isFormMutating}
                  >
                    {savingAction === RECEIPT_STATUS.DRAFT
                      ? "SAVING..."
                      : "SAVE AS DRAFT"}
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      isFormMutating || isContractorChecklistUnavailable
                    }
                  >
                    {savingAction === RECEIPT_STATUS.PENDING_REVIEW
                      ? "SUBMITTING..."
                      : "SUBMIT"}
                  </button>
                </>
              )}

              <button
                type="button"
                className="btn btn-white"
                onClick={handleCancel}
                disabled={isFormMutating}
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
