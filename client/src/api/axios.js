import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sc_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401 && !err.config?.url?.includes("/auth/")) {
      localStorage.removeItem("sc_token");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export function extractError(err, fallback = "Something went wrong") {
  const msg = err?.response?.data?.message;
  if (msg) return msg;
  if (err?.request) return "Cannot reach the server. Make sure it is running, then try again.";
  return fallback;
}
