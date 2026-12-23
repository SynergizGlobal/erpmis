
import axios from "axios";

// Common Base URL
const API = "https://pmis-clfprojects-er.org/erpmis";

// Axios instance
const api = axios.create({
  baseURL: API,
  headers: {
    "Content-Type": "application/json",
  },
});

// GET
export const getApi = (endpoint) =>
  api.get(endpoint).then((response) => response.data);

// POST
export const postApi = (endpoint, data) =>
  api.post(endpoint, data).then((response) => response.data);

// PUT
export const putApi = (endpoint, data) =>
  api.put(endpoint, data).then((response) => response.data);

// DELETE
export const deleteApi = (endpoint) =>
  api.delete(endpoint).then((response) => response.data);

// POST multipart/form-data
export const postMultipartApi = (endpoint, data) =>
  api.post(endpoint, data, {
    headers: {
      "Content-Type": undefined,
    },
  }).then((response) => response.data);

  // GET file as Blob
export const getFileApi = (endpoint) =>
  api.get(endpoint, {
    responseType: "blob",
  }).then((response) => response.data);
