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

export const getAssignableUsers = (obligationId, type) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/${obligationId}/assignable-users`, { params: { type } }).then((r) => r.data);

export const getAssignments = (obligationId) =>
  axiosInstance.get(`${BASE_URL}/test-obligations/${obligationId}/assignments`).then((r) => r.data);

export const saveAssignments = (obligationId, type, userIds) =>
  axiosInstance.put(`${BASE_URL}/test-obligations/${obligationId}/assignments`, { type, userIds }).then((r) => r.data);

/**
 * "Create Test Obligation" wizard — sends the form payload as a JSON blob
 * plus zero or more files in one multipart request, since attachments are
 * optional at creation time and there's no obligation id to attach them to
 * until after it's saved.
 */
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

/**
 * Engineer's review submission. Sends the review payload as JSON plus an
 * optional supporting file (only meaningful for a RAISE_NCR decision) in
 * one multipart request — the endpoint requires multipart/form-data now,
 * even when no file is attached.
 */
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

/** Lists attachments for an NCR — pass attachmentStage to filter to "ISSUE" or "CORRECTIVE_ACTION", or omit for all. */
export const listNcrAttachments = (ncrId, attachmentStage) =>
  axiosInstance
    .get(`${BASE_URL}/ncr-observations/${ncrId}/attachments`, { params: attachmentStage ? { attachmentStage } : {} })
    .then((r) => r.data);

// ---------- Test Generation Engine — TEMPORARY simulation harness ----------
// Calls the endpoints in TestGenerationEngineSimulationController. Delete
// these exports (and the controller, and the page that uses them) once real
// triggers (Material Receipt acceptance, Work Progress approval, Structure
// events) call the engine directly.

export const simulateMaterialReceipt = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/material-receipt`, null, { params }).then((r) => r.data);

export const simulateWorkProgress = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/work-progress`, null, { params }).then((r) => r.data);

export const simulateStructureEvent = (params) =>
  axiosInstance.post(`${BASE_URL}/test-generation-engine/simulate/structure-event`, null, { params }).then((r) => r.data);

// ---------- Structure Reference master (real trigger for PER_STRUCTURE) ----------

export const createStructureReference = (payload) =>
  axiosInstance.post(`${BASE_URL}/structure-references`, payload).then((r) => r.data);

export const listStructureReferences = (contractId) =>
  axiosInstance.get(`${BASE_URL}/structure-references`, { params: { contractId } }).then((r) => r.data);

// ---------- Quality Test Master admin CRUD ----------

export const listQualityTestMasters = () =>
  axiosInstance.get(`${BASE_URL}/test-master-admin`).then((r) => r.data);

export const createQualityTestMaster = (payload) =>
  axiosInstance.post(`${BASE_URL}/test-master-admin`, payload).then((r) => r.data);

export const updateQualityTestMaster = (id, payload) =>
  axiosInstance.put(`${BASE_URL}/test-master-admin/${id}`, payload).then((r) => r.data);

export const setQualityTestMasterActive = (id, active) =>
  axiosInstance.put(`${BASE_URL}/test-master-admin/${id}/active`, null, { params: { active } }).then((r) => r.data);

export const deleteQualityTestMaster = (id) =>
  axiosInstance.delete(`${BASE_URL}/test-master-admin/${id}`).then((r) => r.data);

// ---------- Traceability ----------

export const getTraceability = (obligationId) =>
  axiosInstance.get(`${BASE_URL}/traceability/test-obligation/${obligationId}`).then((r) => r.data);

export const submitCorrectiveAction = (ncrId, payload) =>
  axiosInstance.put(`${BASE_URL}/ncr-observations/${ncrId}/corrective-action`, payload).then((r) => r.data);

export const verifyCorrectiveAction = (ncrId, payload) =>
  axiosInstance.put(`${BASE_URL}/ncr-observations/${ncrId}/verify`, payload).then((r) => r.data);

export default axiosInstance;

/** Contractor enters one 1 / 7 / 28 day stage of a Cube Compressive Strength record. Returns the refreshed detail. */
export const saveTestStage = (id, stageId, payload) =>
  axiosInstance.put(`${BASE_URL}/test-obligations/${id}/stages/${stageId}`, payload).then((r) => r.data);

