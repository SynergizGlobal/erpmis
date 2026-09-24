import axiosInstance from './axiosInstance';

const BASE_URL = '/api/quality';

// ---------- Material Receipt (form already built elsewhere in the app) ----------
export const reviewMaterialReceipt = (id, payload) =>
  axiosInstance.put(`${BASE_URL}/material-receipts/${id}/review`, payload).then((r) => r.data);

// ---------- Quality Test Register / Obligations ----------

/** Paginated grid search. filters: { projectId, sectionId, contractId, materialCode, testStatus, q, dateFrom, dateTo, page, size } */
export const searchTestObligations = (filters) =>
  axiosInstance.get(`${BASE_URL}/test-obligations`, { params: filters }).then((r) => r.data);

/** Distinct materials already generated for a contract — feeds the register's filter dropdown. */
export const getMaterialsForContract = (contractId) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/materials`, { params: { contractId } }).then((r) => r.data);

export const getMyPendingObligations = (contractId) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/pending`, { params: { contractId } }).then((r) => r.data);

export const getTestObligation = (id) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/${id}`).then((r) => r.data);

export const getTestObligationDetail = (id) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/${id}/detail`).then((r) => r.data);

export const createManualTestObligation = (payload, files = []) => {
  const form = new FormData();
  form.append('payload', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  files.forEach((file) => form.append('files', file));
  return axiosInstance
    .post(`${BASE_URL}/test-obligations`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};

export const submitTestResult = (id, payload) =>
  axiosInstance.put(`${BASE_URL}/test-obligations/${id}/submit`, payload).then((r) => r.data);


export const reviewTestResult = (id, payload, file = null) => {
  const form = new FormData();
  form.append('payload', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  if (file) form.append('file', file);
  return axiosInstance
    .put(`${BASE_URL}/test-obligations/${id}/review`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};

/** Removes a wrongly-uploaded attachment — only while the result isn't yet submitted. */
export const deleteTestAttachment = (obligationId, attachmentId) =>
  axiosInstance.delete(`${BASE_URL}/test-obligations/${obligationId}/attachments/${attachmentId}`).then((r) => r.data);

export const uploadTestAttachment = (id, file, uploadedBy, onProgress) => {
  const form = new FormData();
  form.append('file', file);
  return axiosInstance
    .post(`${BASE_URL}/test-obligations/${id}/attachments`, form, {
      params: { uploadedBy },
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    })
    .then((r) => r.data);
};

// ---------- Quality Test Master (lookup) ----------
export const getTestMastersByMaterial = (materialCode) =>
  axiosInstance.get(`${BASE_URL}/test-master/by-material/${materialCode}`).then((r) => r.data);

export const getTestMastersByGroup = (materialGroup) =>
  axiosInstance.get(`${BASE_URL}/test-master/by-group/${materialGroup}`).then((r) => r.data);

// ---------- NCR / Observations ----------

/** filters: { projectId, contractId, ncrType, severity, status, page, size } */
export const searchNcrObservations = (filters) =>
  axiosInstance.get(`${BASE_URL}/ncr-observations`, { params: filters }).then((r) => r.data);

export const getNcrsByObligation = (testObligationId) =>
  axiosInstance.get(`${BASE_URL}/ncr-observations/by-test-obligation/${testObligationId}`).then((r) => r.data);

export const getNcr = (ncrId) =>
  axiosInstance.get(`${BASE_URL}/ncr-observations/${ncrId}`).then((r) => r.data);

export const createManualNcr = (payload) =>
  axiosInstance.post(`${BASE_URL}/ncr-observations`, payload).then((r) => r.data);

/** Uploads a file against an NCR ahead of corrective-action submission — returns { id, filePath, fileName, ... }. */
export const uploadNcrAttachment = (ncrId, file, uploadedBy, attachmentStage = 'CORRECTIVE_ACTION') => {
  const form = new FormData();
  form.append('file', file);
  return axiosInstance
    .post(`${BASE_URL}/ncr-observations/${ncrId}/attachments`, form, {
      params: { uploadedBy, attachmentStage },
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);
};


export const simulateMaterialReceipt = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/material-receipt`, null, { params }).then((r) => r.data);

export const simulateWorkProgress = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/work-progress`, null, { params }).then((r) => r.data);

export const simulateStructureEvent = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/structure-event`, null, { params }).then((r) => r.data);

export const submitCorrectiveAction = (ncrId, payload) =>
  axiosInstance.put(`${BASE_URL}/ncr-observations/${ncrId}/corrective-action`, payload).then((r) => r.data);

export const verifyCorrectiveAction = (ncrId, payload) =>
  axiosInstance.put(`${BASE_URL}/ncr-observations/${ncrId}/verify`, payload).then((r) => r.data);

export default axiosInstance;