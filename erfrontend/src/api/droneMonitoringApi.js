import api from "./axiosInstance";
import { API_BASE_URL } from "../config";

const BASE = `${API_BASE_URL}/api/drone-monitoring`;

const get = (path, params) =>
  api.get(`${BASE}${path}`, { params }).then((res) => res.data);

// Same project list as the Quality Test Register page.
export const getProjects = async () => {
  const { data } = await api.get(`${API_BASE_URL}/material-receipt/dropdown-projects`);
  if (!data.success) throw new Error("Project list request failed");
  return (data.data ?? [])
    .filter((p) => p.projectIdFk && p.projectName)
    .map((p) => ({ id: String(p.projectIdFk), name: p.projectName }));
};

export const getSurveyDates = (projectId) => get("/survey-dates", { projectId });
export const getLocations = (projectId) => get("/locations", { projectId });
export const getMedia = (projectId, surveyDate, location) =>
  get("/media", { projectId, surveyDate, location });

export const createSurvey = (details) =>
  api.post(`${BASE}/surveys`, details).then((res) => res.data.surveyId);

export const uploadFile = (surveyId, file, onProgress) => {
  const body = new FormData();
  body.append("file", file);
  return api.post(`${BASE}/surveys/${surveyId}/files`, body, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 0, // large videos can take a long time
    onUploadProgress: (e) => {
      if (e.total) onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });
};

export const mediaUrl = (mediaId) => `${BASE}/media/${mediaId}/content`;

export const errorMessage = (error) => {
  const status = error.response?.status;
  if (status === 413) return "File is larger than the server allows.";
  return (
    error.response?.data?.message ||
    (status ? `Server error (${status}).` : "Could not reach the server.")
  );
};
