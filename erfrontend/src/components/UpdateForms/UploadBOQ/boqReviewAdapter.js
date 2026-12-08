// Turns the backend extraction response into what BOQReviewModal / ExtractedBOQTable use
// (the same shape as the old createReviewFixture): { metadata, columns, rows, pdfUrl, downloadName }.
//
// A row is { id, page, status, message, values: {columnKey: value}, ...values, raw }.
// The values are available both under row.values and flat on the row, so the table works whichever
// way it reads them. `raw` is the original backend object, used to build the Approve & Save payload.

import { pdfUrlFor } from "./boqReviewApi";

// ---------------------------------------------------------------- column definitions

const text = (key, label, extra = {}) => ({
  key, label, header: label, type: "text", editable: false, required: false, group: "General", ...extra,
});
const number = (key, label, extra = {}) => ({
  key, label, header: label, type: "number", editable: true, required: false, group: "General", ...extra,
});

export const LOA_COLUMNS = [
  text("id", "Id", { width: 70, group: "Identifiers" }),
  text("projectId", "Project Id", { width: 90, group: "Identifiers" }),
  text("contractId", "Contract Id", { width: 100, group: "Identifiers" }),
  text("boqType", "BOQ Type", { width: 90, group: "Identifiers" }),
  text("scheduleCodeDesc", "Schedule Code & Description", { width: 240, multiline: true, group: "Details" }),
  text("itemCode", "Item Code", { width: 110, editable: true, required: true, group: "Details" }),
  text("itemDescription", "Item Description", { width: 340, editable: true, multiline: true, type: "textarea", group: "Details" }),
  number("itemQty", "Item Qty.", { width: 110, required: true, group: "Quantities" }),
  text("qtyUnit", "Qty. Unit", { width: 90, editable: true, group: "Quantities" }),
  number("unitRate", "Unit Rate", { width: 110, required: true, group: "Pricing" }),
  number("basicValue", "Basic Value", { width: 130, required: true, group: "Pricing" }),
  number("esclPercent", "Escl. (%)", { width: 90, group: "Pricing" }),
  number("advtValue", "Advt. Value", { width: 130, required: true, group: "Pricing" }),
  number("bidRate", "Bid Rate", { width: 90, group: "Pricing" }),
  text("aboveBelow", "Above / Below", { width: 100, group: "Pricing" }),
  number("acceptedRate", "Accepted Rate", { width: 120, group: "Pricing" }),
];

export const SCHEDULE_G_COLUMNS = [
  text("id", "Id", { width: 70, group: "Identifiers" }),
  text("projectId", "Project Id", { width: 90, group: "Identifiers" }),
  text("contractId", "Contract Id", { width: 100, group: "Identifiers" }),
  text("boqItem", "BOQ Item", { width: 170, editable: true, group: "Details" }),
  number("scheduleWeight", "Schedule Weight", { width: 120, group: "Weights" }),
  text("department", "Department", { width: 160, editable: true, required: true, group: "Details" }),
  number("deptWeight", "Dept. Weight", { width: 110, group: "Weights" }),
  text("itemCategory", "Item Category", { width: 170, editable: true, required: true, group: "Details" }),
  text("itemCategoryApplicable", "Item Category Applicable", { width: 130, editable: true, group: "Details" }),
  text("itemSubCategory", "Item Sub-Category", { width: 160, editable: true, group: "Details" }),
  number("itemWeight", "Item Weight", { width: 110, group: "Weights" }),
  text("paymentStage", "Payment Stage", { width: 260, editable: true, multiline: true, group: "Payment" }),
  number("paymentStageWeight", "Payment Stage Weight", { width: 140, group: "Weights" }),
  text("paymentBasis", "Payment Basis", { width: 220, editable: true, multiline: true, group: "Payment" }),
  text("measurementUnit", "Measurement Unit", { width: 120, editable: true, group: "Details" }),
  text("totalWeight", "Total Weight", { width: 120, group: "Weights" }),
  text("remarks", "Remarks", { width: 180, editable: true, group: "Details" }),
];

// ---------------------------------------------------------------- backend -> rows

const idOf = (value) => String(value);

function loaRow(item) {
  const values = {
    id: item.id, projectId: item.projectId, contractId: item.contractId, boqType: item.boqType,
    scheduleCodeDesc: item.scheduleCodeDesc, itemCode: item.itemCode, itemDescription: item.itemDescription,
    itemQty: item.itemQty, qtyUnit: item.qtyUnit, unitRate: item.unitRate, basicValue: item.basicValue,
    esclPercent: item.esclPercent, advtValue: item.advtValue, bidRate: item.bidRate,
    aboveBelow: item.aboveBelow, acceptedRate: item.acceptedRate,
  };
  return {
    ...values,
    id: idOf(item.id),
    page: item.sourcePage || 1,
    status: item.validationStatus,            // OK | WARNING | ERROR
    message: item.validationMessage,
    values,
    raw: item,
  };
}

function scheduleGRow(item) {
  const values = {
    id: item.id, projectId: item.projectId, contractId: item.contractId, boqItem: item.boqItem,
    scheduleWeight: item.scheduleWeight, department: item.department, deptWeight: item.deptWeight,
    itemCategory: item.itemCategory, itemCategoryApplicable: item.itemCategoryApplicable,
    itemSubCategory: item.itemSubCategory, itemWeight: item.itemWeight, paymentStage: item.paymentStage,
    paymentStageWeight: item.paymentStageWeight, paymentBasis: item.paymentBasis,
    measurementUnit: item.measurementUnit, totalWeight: item.totalWeight, remarks: item.remarks,
  };
  return {
    ...values,
    id: idOf(item.id),
    page: item.sourcePage || 1,
    status: item.validationStatus,
    message: item.validationMessage,
    values,
    raw: item,
  };
}

/** Everything the modal needs once the backend has data. `view` is the ExtractionView response. */
export function buildReview(document, contract, view) {
  const isLoa = view.kind === "LOA";
  const header = view.header ?? {};
  return {
    kind: view.kind,
    metadata: {
      contractName: contract?.contractName ?? contract?.contractId ?? document.contractId,
      documentName: document.fileName,
      version: document.version ?? "V1",
      boqType: document.documentTypeName,
      agreementDate: header.loaDate ?? "—",
    },
    columns: isLoa ? LOA_COLUMNS : SCHEDULE_G_COLUMNS,
    rows: isLoa ? (view.items ?? []).map(loaRow) : (view.scheduleGRows ?? []).map(scheduleGRow),
    messages: view.messages ?? [],
    note: view.note ?? "",
    pdfUrl: pdfUrlFor(document),
    downloadName: document.fileName ? `${document.fileName}.pdf` : "boq.pdf",
  };
}

// ---------------------------------------------------------------- editing helpers

/** Value of a cell after the user's edits. */
export function getEffectiveValue(row, columnKey, draftChanges) {
  const edited = draftChanges?.[row.id];
  if (edited && Object.prototype.hasOwnProperty.call(edited, columnKey)) return edited[columnKey];
  return row.values?.[columnKey];
}

const isBlank = (value) => value === null || value === undefined || String(value).trim() === "";
const toNumber = (value) => {
  if (isBlank(value)) return null;
  const n = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

/** Client-side checks before Approve & Save. Returns { "rowId:columnKey": message }. */
export function validateExtraction(kind, columns, rows, draftChanges) {
  const errors = {};
  rows.forEach((row, index) => {
    const label = `Row ${index + 1}`;
    const itemType = String(row.raw?.itemType ?? "").toLowerCase();
    const lumpsum = itemType.startsWith("lump");
    const deleted = row.raw?.deletedItem === true;

    columns.forEach((column) => {
      if (!column.editable) return;
      const value = getEffectiveValue(row, column.key, draftChanges);

      if (column.type === "number") {
        const n = toNumber(value);
        if (Number.isNaN(n)) {
          errors[`${row.id}:${column.key}`] = `${label}: ${column.label} must be a number`;
          return;
        }
        // lumpsum items have no qty / unit rate, deleted Schedule G stages have no weight
        if (column.required && n === null && !lumpsum && !deleted) {
          errors[`${row.id}:${column.key}`] = `${label}: ${column.label} is required`;
        }
      } else if (column.required && isBlank(value) && !lumpsum && !deleted) {
        errors[`${row.id}:${column.key}`] = `${label}: ${column.label} is required`;
      }
    });
  });
  return errors;
}

// ---------------------------------------------------------------- rows -> backend payload

const LOA_NUMERIC = ["itemQty", "unitRate", "basicValue", "esclPercent", "advtValue", "bidRate", "acceptedRate"];
const G_NUMERIC = ["scheduleWeight", "deptWeight", "itemWeight", "paymentStageWeight"];

/** Body of POST .../extraction/approve with the edits applied to the original backend objects. */
export function toApprovePayload(kind, columns, rows, draftChanges) {
  const numeric = kind === "LOA" ? LOA_NUMERIC : G_NUMERIC;
  const editable = columns.filter((c) => c.editable).map((c) => c.key);

  const merged = rows.map((row) => {
    const next = { ...row.raw };
    editable.forEach((key) => {
      const value = getEffectiveValue(row, key, draftChanges);
      next[key] = numeric.includes(key) ? toNumber(value) : isBlank(value) ? null : String(value);
    });
    return next;
  });
  return kind === "LOA" ? { items: merged } : { scheduleGRows: merged };
}