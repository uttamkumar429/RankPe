import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/admin/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/forgot-password/check",
  "/auth/reset-password",
];

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const MAX_GET_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor with silent auto-retry on transient Render wake-up / network blips
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;
    const method = String(config.method || "get").toLowerCase();
    const isTransient = !error.response || RETRYABLE_STATUSES.has(status);

    if (method === "get" && isTransient) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < MAX_GET_RETRIES) {
        config.__retryCount += 1;
        await sleep(1200 * config.__retryCount);
        return api(config);
      }
    }

    const requestUrl = config.url || "";
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (
      status === 401 &&
      !isPublicAuthRequest &&
      window.location.pathname !== "/login"
    ) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default api;
