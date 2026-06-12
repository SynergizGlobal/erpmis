import api from "../../../api/axiosInstance";

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn("Session expired, logging out...");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/swrpmis/";
    }
    return Promise.reject(error);
  }
);
