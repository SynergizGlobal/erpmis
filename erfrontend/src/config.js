const getApiUrl = () => {
  const envUrl = process.env.REACT_APP_API_URL;

  if (envUrl) {
    return envUrl;
  }

  if (process.env.NODE_ENV === "production") {
    return "http://20.193.168.130:8445/erpmis";
  } else {
    return "http://localhost:8080";
  }
};

export const API_BASE_URL = getApiUrl();