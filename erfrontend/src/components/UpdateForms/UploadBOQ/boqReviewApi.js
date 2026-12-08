// API calls for the BOQ review modal. They match the Spring Boot controller:
//   GET  /api/boq-contract-documents/{id}/extraction
//   POST /api/boq-contract-documents/{id}/extract?force=
//   POST /api/boq-contract-documents/{id}/extraction/approve
//   POST /api/boq-contract-documents/{id}/schedule-g/import-excel

// TODO: adapt these two to your project. If you already have an axios instance with the base URL and the
// auth header configured, use it inside request() instead of fetch.
const API_BASE = process.env.REACT_APP_API_URL;

function authHeaders() {
  const token = window.localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = "GET", body, formData } = {}) {
  const headers = { ...authHeaders() };
  let payload;
  if (formData) {
    payload = formData; // the browser sets the multipart boundary itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: payload,
    credentials: "include",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      message = data.message || data.error || message;
    } catch {
      /* body was not JSON */
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

const base = (documentId) => `/api/boq-contract-documents/${documentId}`;

/** Status plus (once extracted) the data for the grid. */
export const getExtraction = (documentId) => request(`${base(documentId)}/extraction`);

/** Starts the background extraction. force=true re-runs a failed or not yet approved document. */
export const startExtraction = (documentId, { force = false } = {}) =>
  request(`${base(documentId)}/extract?force=${force}`, { method: "POST" });

/** Approve & Save. Body: { items } for an Accepted LOA, { scheduleGRows } for a Schedule G. */
export const approveExtraction = (documentId, body) =>
  request(`${base(documentId)}/extraction/approve`, { method: "POST", body });

/** Schedule G: load the rows from the Excel data-structure template. */
export const importScheduleGExcel = (documentId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return request(`${base(documentId)}/schedule-g/import-excel`, { method: "POST", formData });
};

/** URL the PDF viewer loads (the viewUrl from the document list response). */
export const pdfUrlFor = (document) =>
  document.viewUrl ? `${API_BASE}${document.viewUrl}` : `${API_BASE}${base(document.id)}/view`;
