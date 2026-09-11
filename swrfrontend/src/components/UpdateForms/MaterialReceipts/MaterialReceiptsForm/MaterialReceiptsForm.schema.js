import { z } from "zod";
import { isAfter, isValid, parseISO, startOfDay } from "date-fns";

const normalizedString = z.preprocess(
  (value) => value ?? "",
  z.string()
);

const requiredString = (message) =>
  z.preprocess(
    (value) => value ?? "",
    z.string().refine(
      (value) => value.trim().length > 0,
      { message }
    )
  );

const quantitySchema = z.preprocess(
  (value) => value ?? "",
  z
    .string()
    .refine(
      (value) => value.trim().length > 0,
      { message: "Quantity is required." }
    )
    .refine(
      (value) => {
        const quantityText = value.trim();

        if (!quantityText) {
          return true;
        }

        const quantity = Number(quantityText);

        return Number.isFinite(quantity) && quantity > 0;
      },
      { message: "Quantity must be greater than zero." }
    )
);

const optionalMaterialRowSchema = z.object({
  itemId: z.number().int().positive().nullable().optional(),
  materialCode: normalizedString,
  materialName: normalizedString,
  specification: normalizedString,
  size: normalizedString,
  unit: normalizedString,
  quantity: normalizedString,
  remarks: normalizedString,
  verifiedQuantity: normalizedString,
  engineerDecision: normalizedString,
  engineerRemarks: normalizedString
});

const requiredMaterialRowSchema =
  optionalMaterialRowSchema.extend({
    materialCode: requiredString("Material is required."),
    unit: requiredString("Unit is required."),
    quantity: quantitySchema
  });

const documentChecklistItemSchema = z.object({
  id: z.union([z.string(), z.number()]),
  documentId: z.union([z.string(), z.number()]),
  checklistDocumentId: z
    .union([z.string(), z.number()])
    .nullable()
    .optional(),
  docId: z.union([z.string(), z.number()]).nullable().optional(),
  name: normalizedString,
  persistedDocType: normalizedString.optional(),
  fileName: normalizedString.optional(),
  downloadUrl: normalizedString.optional(),
  mandatory: z.boolean(),
  checklist: z.boolean(),
  existing: z.boolean().optional(),
  file: z.unknown().nullable().optional()
});

const createDocumentsSchema = (shouldValidateMandatory) =>
  z
    .array(documentChecklistItemSchema)
    .superRefine((documents, context) => {
      if (!shouldValidateMandatory) {
        return;
      }

      const hasMissingMandatoryDocument = documents.some(
        (document) =>
          document.mandatory === true &&
          !document.file &&
          !document.downloadUrl
      );

      if (hasMissingMandatoryDocument) {
        context.addIssue({
          code: "custom",
          path: ["root"],
          message: "Please upload all mandatory documents."
        });
      }
    });

const isCompleteMaterialRow = (row) => {
  const materialCode = row.materialCode.trim();
  const unit = row.unit.trim();
  const quantityText = row.quantity.trim();
  const quantity = Number(quantityText);

  return (
    Boolean(materialCode) &&
    Boolean(unit) &&
    Boolean(quantityText) &&
    Number.isFinite(quantity) &&
    quantity > 0
  );
};

export const createMaterialReceiptSchema = (mode) => {
  const isContractorCreateMode = mode === "CONTRACTOR_CREATE";
  const isContractorEditMode = mode === "CONTRACTOR_EDIT";
  const isContractorFormMode =
    isContractorCreateMode || isContractorEditMode;
  const isEngineerReviewMode = mode === "ENGINEER_REVIEW";

  return z.object({
    project: requiredString("Project is required"),
    section: isContractorFormMode
      ? requiredString("Section is required")
      : normalizedString,
    contract: requiredString("Contract is required"),
    workPackage: normalizedString,
    supplier: requiredString("Source / Supplier is required"),
    batchLotNo: requiredString("Batch / Lot No. is required"),
    invoiceNo: requiredString("Invoice No. is required"),
    vehicleChallanNo: normalizedString,
    dateOfDelivery: requiredString(
      "Date of Delivery is required"
    ),
    remarks: normalizedString,
    materialRows: isContractorFormMode
      ? z
          .array(requiredMaterialRowSchema)
          .refine(
            (rows) =>
              rows.length > 0 &&
              rows.some(isCompleteMaterialRow),
            {
              message:
                "At least one complete material detail is required.",
              path: ["root"]
            }
          )
      : z.array(optionalMaterialRowSchema),
    documents: createDocumentsSchema(isContractorFormMode),
    engineerOverallRemarks: normalizedString
  }).superRefine((formData, context) => {
    if (isContractorFormMode && formData.dateOfDelivery.trim()) {
      const deliveryDate = parseISO(formData.dateOfDelivery);

      if (!isValid(deliveryDate)) {
        context.addIssue({
          code: "custom",
          path: ["dateOfDelivery"],
          message: "Enter a valid Date of Delivery."
        });
      } else if (
        isAfter(startOfDay(deliveryDate), startOfDay(new Date()))
      ) {
        context.addIssue({
          code: "custom",
          path: ["dateOfDelivery"],
          message: "Date of Delivery cannot be in the future."
        });
      }
    }

    if (!isEngineerReviewMode) {
      return;
    }

    formData.materialRows.forEach((row, index) => {
      const verifiedQuantityText = row.verifiedQuantity.trim();
      const receivedQuantity = Number(row.quantity);
      const verifiedQuantity = Number(verifiedQuantityText);

      if (!verifiedQuantityText) {
        context.addIssue({
          code: "custom",
          path: ["materialRows", index, "verifiedQuantity"],
          message: "Verified quantity is required."
        });
      } else if (!Number.isFinite(verifiedQuantity)) {
        context.addIssue({
          code: "custom",
          path: ["materialRows", index, "verifiedQuantity"],
          message: "Enter a valid verified quantity."
        });
      } else if (verifiedQuantity < 0) {
        context.addIssue({
          code: "custom",
          path: ["materialRows", index, "verifiedQuantity"],
          message: "Verified quantity cannot be negative."
        });
      } else if (
        Number.isFinite(receivedQuantity) &&
        verifiedQuantity > receivedQuantity
      ) {
        context.addIssue({
          code: "custom",
          path: ["materialRows", index, "verifiedQuantity"],
          message: "Verified quantity cannot exceed quantity received."
        });
      }

      if (
        !["Accepted", "Partially Accepted", "Rejected"].includes(
          row.engineerDecision
        )
      ) {
        context.addIssue({
          code: "custom",
          path: ["materialRows", index, "engineerDecision"],
          message: "Item decision is required."
        });
      }
    });

    const hasRejectedItem = formData.materialRows.some(
      (row) => row.engineerDecision === "Rejected"
    );

    if (
      hasRejectedItem &&
      !formData.engineerOverallRemarks.trim()
    ) {
      context.addIssue({
        code: "custom",
        path: ["engineerOverallRemarks"],
        message: "Overall remarks are required for a rejected receipt."
      });
    }
  });
};
