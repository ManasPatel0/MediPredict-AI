import axios from "axios";

const API_BASE_URL =
  import.meta.env?.VITE_API_URL?.trim() || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthAttempt =
      url.includes("/login") || url.includes("/signup");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("medipredict:unauthorized"));
    }

    return Promise.reject(error);
  }
);

/**
 * Safely convert FastAPI / Axios errors (including 422 Pydantic validation arrays)
 * into a concise user-facing string.
 */
export function extractApiError(err, fallbackMessage = "Something went wrong.") {
  if (!err) return fallbackMessage;

  if (!err.response) {
    if (err.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }
    return "Cannot connect to the MediPredict server. Please ensure the backend is running.";
  }

  const detail = err.response?.data?.detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        const field = Array.isArray(item?.loc)
          ? item.loc[item.loc.length - 1]
          : "";
        const msg = item?.msg || "Invalid value";
        return field ? `${field}: ${msg}` : msg;
      })
      .join(" | ");
  }

  if (detail && typeof detail === "object" && detail.message) {
    return String(detail.message);
  }

  return fallbackMessage;
}

export default api;
