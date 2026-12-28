import axios from "axios";
import { clearSession, getToken } from "./session";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token expire ho jaye to logout karke login page par bhejo
const PUBLIC = ["/auth/login", "/auth/forgot", "/auth/reset", "/auth/setup", "/auth/setup-status"];
api.interceptors.response.use((res) => res, (error) => {
  if (error.response?.status === 401 && !PUBLIC.includes(error.config.url)) {
    clearSession();
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export const errorText = (error, fallback = "Unable to connect to server") => error.response?.data?.message || fallback;

export default api;
