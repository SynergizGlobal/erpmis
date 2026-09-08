import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

export const getMaterialReceiptDetailsQueryKey = (receiptId) => [
  "material-receipt",
  "details",
  receiptId
];

const createMaterialReceiptDetailsError = (message, status) => {
  const error = new Error(message || "Failed to load material receipt details.");
  error.status = status;
  return error;
};

export const fetchMaterialReceiptDetails = async (receiptId, signal) => {
  const normalizedReceiptId = String(receiptId ?? "").trim();

  if (!normalizedReceiptId) {
    throw createMaterialReceiptDetailsError(
      "Material receipt ID is required.",
      400
    );
  }

  const response = await api.get(
    `${API_BASE_URL}/material-receipt/view/${encodeURIComponent(normalizedReceiptId)}`,
    { signal }
  );
  const payload = response.data;

  if (payload?.success !== true || !payload?.data) {
    throw createMaterialReceiptDetailsError(
      payload?.message,
      response.status
    );
  }

  return payload.data;
};

export const getMaterialReceiptDetailsErrorStatus = (error) =>
  error?.status ?? error?.response?.status ?? null;

export const getMaterialReceiptDetailsErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Failed to load material receipt details.";
