// apsService.js

import axios from "axios";

const API = "https://pmis-clfprojects-er.org/erpmis/api/aps";

export const getToken = () =>
  axios.get(`${API}/token`);

export const uploadModel = (formData) =>
  axios.post(
    `${API}/upload`,
    formData,
    {
      headers: {
        "Content-Type":
          "multipart/form-data"
      }
    }
  );

export const translateModel = (urn) =>
  axios.post(
    `${API}/translate/${urn}`
  );