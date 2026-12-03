export const LOCAL_BOQ_PDF_URL =
  "/local-fixtures/boq/godda-agreement-accepted-rate.pdf";

export const LOCAL_BOQ_PDF_NAME = "Godda Agreement_Accepted Rate.pdf";

export const BOQ_REVIEW_COLUMNS = [
  {
    id: "row-number",
    key: "rowNumber",
    sourceLabel: "Sl. No.",
    label: "Sl. No.",
    group: "Reference",
    dataType: "integer",
    editable: false,
    required: false,
    order: 1,
    width: 55,
  },
  {
    id: "project-id",
    key: "projectId",
    sourceLabel: "Project Id",
    label: "Project ID",
    group: "Reference",
    dataType: "text",
    editable: false,
    required: true,
    order: 2,
    width: 75,
  },
  {
    id: "contract-id",
    key: "contractId",
    sourceLabel: "Contract Id",
    label: "Contract ID",
    group: "Reference",
    dataType: "text",
    editable: false,
    required: true,
    order: 3,
    width: 75,
  },
  {
    id: "boq-type",
    key: "boqType",
    sourceLabel: "BOQ Type",
    label: "BOQ Type",
    group: "Reference",
    dataType: "text",
    editable: false,
    required: true,
    order: 4,
    width: 90,
  },
  {
    id: "schedule-description",
    key: "scheduleDescription",
    sourceLabel: "Schedule Code & Description",
    label: "Schedule Code & Description",
    group: "Schedule",
    dataType: "multiline-text",
    editable: true,
    required: true,
    order: 5,
    width: 190,
  },
  {
    id: "item-code",
    key: "itemCode",
    sourceLabel: "Item Code",
    label: "Item Code",
    group: "Item",
    dataType: "text",
    editable: true,
    required: true,
    unique: true,
    order: 6,
    width: 95,
  },
  {
    id: "item-description",
    key: "itemDescription",
    sourceLabel: "Item Description",
    label: "Item Description",
    group: "Item",
    dataType: "multiline-text",
    editable: true,
    required: true,
    order: 7,
    width: 320,
  },
  {
    id: "item-quantity",
    key: "itemQuantity",
    sourceLabel: "Item Qty.",
    label: "Item Qty.",
    group: "Item",
    dataType: "decimal",
    editable: true,
    required: true,
    min: 0,
    order: 8,
    width: 90,
  },
  {
    id: "unit",
    key: "unit",
    sourceLabel: "Qty. Unit",
    label: "Qty. Unit",
    group: "Item",
    dataType: "select",
    options: ["cum", "sqm", "rm", "nos", "mt", "lumpsum"],
    editable: true,
    required: true,
    order: 9,
    width: 85,
  },
  {
    id: "basic-value",
    key: "basicValue",
    sourceLabel: "Basic Value",
    label: "Basic Value",
    group: "Valuation",
    dataType: "currency",
    editable: true,
    required: false,
    min: 0,
    order: 10,
    width: 115,
  },
  {
    id: "escalation",
    key: "escalation",
    sourceLabel: "Escalation",
    label: "Escalation",
    group: "Valuation",
    dataType: "currency",
    editable: true,
    required: false,
    min: 0,
    order: 11,
    width: 105,
  },
  {
    id: "additional-value",
    key: "additionalValue",
    sourceLabel: "Additional Value",
    label: "Additional Value",
    group: "Valuation",
    dataType: "currency",
    editable: true,
    required: false,
    min: 0,
    order: 12,
    width: 115,
  },
  {
    id: "bid-rate-below",
    key: "bidRateBelow",
    sourceLabel: "Below",
    label: "Below",
    group: "Bid Rate",
    dataType: "decimal",
    editable: true,
    required: false,
    min: 0,
    order: 13,
    width: 95,
  },
  {
    id: "bid-rate-above",
    key: "bidRateAbove",
    sourceLabel: "Above",
    label: "Above",
    group: "Bid Rate",
    dataType: "decimal",
    editable: true,
    required: false,
    min: 0,
    order: 14,
    width: 95,
  },
  {
    id: "accepted-rate",
    key: "acceptedRate",
    sourceLabel: "Accepted Rate",
    label: "Accepted Rate",
    group: "Bid Rate",
    dataType: "currency",
    editable: true,
    required: true,
    min: 0,
    order: 15,
    width: 115,
  },
  {
    id: "accepted-value",
    key: "acceptedValue",
    sourceLabel: "Accepted Value",
    label: "Accepted Value",
    group: "Calculated",
    dataType: "currency",
    editable: false,
    required: false,
    calculation: ["itemQuantity", "acceptedRate"],
    order: 16,
    width: 125,
  },
];

const BASE_ROWS = [
  {
    id: "boq-row-1",
    sourcePage: 1,
    values: {
      rowNumber: 1,
      projectId: "P02",
      contractId: "C01",
      boqType: "SOR",
      scheduleDescription: "Sch. Code & Desc: 1.1 Earthwork",
      itemCode: "02201",
      itemDescription:
        "Earthwork in excavation by mechanical means in ordinary soil, including disposal and dressing of sides.",
      itemQuantity: 2247,
      unit: "cum",
      basicValue: 472544.1,
      escalation: 0,
      additionalValue: 472544.1,
      bidRateBelow: "",
      bidRateAbove: "",
      acceptedRate: 210.3,
    },
    confidence: {
      itemCode: 0.98,
      itemDescription: 0.94,
      itemQuantity: 0.96,
      unit: 0.97,
      basicValue: 0.9,
      acceptedRate: 0.92,
    },
  },
  {
    id: "boq-row-2",
    sourcePage: 2,
    values: {
      rowNumber: 2,
      projectId: "P02",
      contractId: "C01",
      boqType: "SOR",
      scheduleDescription: "Sch. Code & Desc: 1.1 Earthwork",
      itemCode: "02204",
      itemDescription:
        "Providing and laying in position machine batched and machine mixed cement concrete of specified grade.",
      itemQuantity: 384,
      unit: "cum",
      basicValue: 1060766.08,
      escalation: 0,
      additionalValue: 1060766.08,
      bidRateBelow: "",
      bidRateAbove: "",
      acceptedRate: 2783.22,
    },
    confidence: {
      itemCode: 0.96,
      itemDescription: 0.89,
      itemQuantity: 0.93,
      unit: 0.95,
      basicValue: 0.86,
      acceptedRate: 0.76,
    },
  },
  {
    id: "boq-row-3",
    sourcePage: 3,
    values: {
      rowNumber: 3,
      projectId: "P02",
      contractId: "C01",
      boqType: "SOR",
      scheduleDescription: "Sch. Code & Desc: 2.1 Substructure",
      itemCode: "03112",
      itemDescription:
        "Providing and laying reinforced cement concrete in foundations and substructure complete.",
      itemQuantity: 142.5,
      unit: "cum",
      basicValue: 1264818.75,
      escalation: 12500,
      additionalValue: 1277318.75,
      bidRateBelow: 2.5,
      bidRateAbove: "",
      acceptedRate: 8875.92,
    },
    confidence: {
      itemCode: 0.97,
      itemDescription: 0.92,
      itemQuantity: 0.88,
      unit: 0.96,
      acceptedRate: 0.91,
    },
  },
  {
    id: "boq-row-4",
    sourcePage: 4,
    values: {
      rowNumber: 4,
      projectId: "P02",
      contractId: "C01",
      boqType: "SOR",
      scheduleDescription: "Sch. Code & Desc: 3.2 Drainage",
      itemCode: "04108",
      itemDescription:
        "Construction of masonry drain including excavation, bedding and finishing complete.",
      itemQuantity: 680,
      unit: "rm",
      basicValue: 816000,
      escalation: 0,
      additionalValue: 816000,
      bidRateBelow: "",
      bidRateAbove: 1.75,
      acceptedRate: 1200,
    },
    confidence: {
      itemCode: 0.95,
      itemDescription: 0.9,
      itemQuantity: 0.79,
      unit: 0.94,
      acceptedRate: 0.93,
    },
  },
  {
    id: "boq-row-5",
    sourcePage: 5,
    values: {
      rowNumber: 5,
      projectId: "P02",
      contractId: "C01",
      boqType: "SOR",
      scheduleDescription: "Sch. Code & Desc: 4.1 Miscellaneous",
      itemCode: "05216",
      itemDescription:
        "Providing and fixing approved quality signage including supports and all accessories.",
      itemQuantity: 18,
      unit: "nos",
      basicValue: 153000,
      escalation: 0,
      additionalValue: 153000,
      bidRateBelow: "",
      bidRateAbove: "",
      acceptedRate: 8500,
    },
    confidence: {
      itemCode: 0.97,
      itemDescription: 0.84,
      itemQuantity: 0.95,
      unit: 0.97,
      acceptedRate: 0.9,
    },
  },
];

export const getEffectiveValue = (row, columnKey, draftChanges) => {
  if (columnKey === "acceptedValue") {
    const quantity = Number(
      draftChanges[row.id]?.itemQuantity ?? row.values.itemQuantity,
    );
    const acceptedRate = Number(
      draftChanges[row.id]?.acceptedRate ?? row.values.acceptedRate,
    );

    return Number.isFinite(quantity) && Number.isFinite(acceptedRate)
      ? quantity * acceptedRate
      : "";
  }

  return draftChanges[row.id]?.[columnKey] ?? row.values[columnKey] ?? "";
};

export const createReviewFixture = (document, contract) => ({
  extractionId: `fixture-${document.id}`,
  extractionVersion: 1,
  pdfUrl: LOCAL_BOQ_PDF_URL,
  downloadName: LOCAL_BOQ_PDF_NAME,
  metadata: {
    documentName: document.fileName,
    version: "V1",
    boqType: document.fileType,
    agreementDate: "05-Mar-2026",
    contractName: contract.contractName,
  },
  columns: BOQ_REVIEW_COLUMNS.map((column) => ({ ...column })),
  rows: BASE_ROWS.map((row) => ({
    ...row,
    values: { ...row.values },
    confidence: { ...row.confidence },
  })),
});

export const validateReview = (columns, rows, draftChanges) => {
  const errors = {};
  const itemCodeRows = new Map();

  rows.forEach((row) => {
    columns.forEach((column) => {
      if (!column.editable) return;

      const value = getEffectiveValue(row, column.key, draftChanges);
      const stringValue = String(value ?? "").trim();
      const errorKey = `${row.id}:${column.key}`;

      if (column.required && !stringValue) {
        errors[errorKey] = `${column.label} is required`;
        return;
      }

      if (
        stringValue &&
        ["decimal", "currency", "integer"].includes(column.dataType)
      ) {
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue)) {
          errors[errorKey] = `${column.label} must be a valid number`;
        } else if (column.min !== undefined && numericValue < column.min) {
          errors[errorKey] = `${column.label} cannot be negative`;
        }
      }
    });

    const itemCode = String(
      getEffectiveValue(row, "itemCode", draftChanges),
    )
      .trim()
      .toLowerCase();

    if (itemCode) {
      const matchingRows = itemCodeRows.get(itemCode) ?? [];
      matchingRows.push(row.id);
      itemCodeRows.set(itemCode, matchingRows);
    }
  });

  itemCodeRows.forEach((rowIds) => {
    if (rowIds.length < 2) return;
    rowIds.forEach((rowId) => {
      errors[`${rowId}:itemCode`] = "Item code must be unique";
    });
  });

  return errors;
};

