import axios from "axios";
import { API_URL } from "./apiUrl";

/** Shared axios setup for the PhishX frontend. */
export { API_URL };

export const isConfigured = Boolean(API_URL);

axios.defaults.withCredentials = true;

axios.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem("token") || localStorage.getItem("phishx_token");
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});
