import { z } from "zod";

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
  materialCode: normalizedString,
  materialName: normalizedString,
  specification: normalizedString,
  size: normalizedString,
  unit: normalizedString,
  quantity: normalizedString,
  remarks: normalizedString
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
  name: normalizedString,
  mandatory: z.boolean(),
  checklist: z.boolean(),
  file: z.unknown().nullable().optional()
});

const createDocumentsSchema = (isEditMode) =>
  z
    .array(documentChecklistItemSchema)
    .superRefine((documents, context) => {
      if (isEditMode) {
        return;
      }

      const hasMissingMandatoryDocument = documents.some(
        (document) =>
          document.mandatory === true && document.file == null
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

export const createMaterialReceiptSchema = (isEditMode) =>
  z.object({
    project: requiredString("Project is required"),
    section: normalizedString,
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
    materialRows: isEditMode
      ? z.array(optionalMaterialRowSchema)
      : z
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
          ),
    documents: createDocumentsSchema(isEditMode)
  });
