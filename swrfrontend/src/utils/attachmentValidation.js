import { z } from "zod";

export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
export const MAX_TOTAL_ATTACHMENT_SIZE = 50 * 1024 * 1024;
export const ATTACHMENT_INPUT_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

const SUPPORTED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);
const SUPPORTED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const getFileExtension = (fileName) =>
  fileName.split(".").pop()?.toLowerCase() ?? "";

const isFileLike = (value) =>
  value !== null &&
  typeof value === "object" &&
  typeof value.name === "string" &&
  typeof value.size === "number" &&
  typeof value.type === "string";

const hasSupportedMimeType = (mimeType) =>
  SUPPORTED_MIME_TYPES.has(mimeType) ||
  !mimeType ||
  mimeType === "application/octet-stream";

export const attachmentFileSchema = z
  .custom(isFileLike, { message: "Select a valid file." })
  .refine((file) => file?.size > 0, {
    message: "Empty files cannot be uploaded.",
  })
  .refine(
    (file) =>
      SUPPORTED_EXTENSIONS.has(getFileExtension(file?.name ?? "")),
    { message: "Only PDF, JPG, JPEG, and PNG files are supported." }
  )
  .refine((file) => hasSupportedMimeType(file?.type), {
    message: "Only PDF, JPG, JPEG, and PNG files are supported.",
  })
  .refine((file) => file?.size <= MAX_ATTACHMENT_SIZE, {
    message: "File size must not exceed 10 MB.",
  });

const getFileName = (file) =>
  typeof file?.name === "string" && file.name ? file.name : "Selected file";

export function validateAttachmentFile(file) {
  const result = attachmentFileSchema.safeParse(file);

  if (result.success) {
    return { success: true, file: result.data, error: null };
  }

  return {
    success: false,
    file: null,
    error: `${getFileName(file)}: ${
      result.error.issues[0]?.message || "File validation failed."
    }`,
  };
}

export const validateAttachmentBatch = (incomingFiles, queuedFiles = []) => {
  const files = Array.from(incomingFiles ?? []);
  const existingFiles = Array.from(queuedFiles ?? []);
  const acceptedFiles = [];
  const errors = [];
  let totalSize = existingFiles.reduce(
    (sum, file) => sum + (typeof file?.size === "number" ? file.size : 0),
    0
  );

  files.forEach((file) => {
    const result = validateAttachmentFile(file);

    if (!result.success) {
      errors.push(result.error);
      return;
    }

    if (totalSize + result.file.size > MAX_TOTAL_ATTACHMENT_SIZE) {
      errors.push(
        `${result.file.name}: Total attachment size must not exceed 50 MB.`
      );
      return;
    }

    acceptedFiles.push(result.file);
    totalSize += result.file.size;
  });

  return { acceptedFiles, errors };
};
