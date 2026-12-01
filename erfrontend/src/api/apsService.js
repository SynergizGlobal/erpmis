// apsService.js

import axios from "axios";

const API = "http://localhost:8080/api/aps";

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