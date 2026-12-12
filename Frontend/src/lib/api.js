import axios from "axios";
import { toast } from "@/components/ui/use-toast";

// Create an axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

/*
  This interceptor adds the auth token to every request if it exists,
  and handles global 401 errors (e.g., expired token) by logging the user out.
*/
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      // This correctly matches your backend middleware
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global response error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    // A 401 from the login/signup endpoints just means wrong credentials;
    // only treat it as an expired session when a token was actually sent.
    const isAuthAttempt = /\/auth\/(login|register|otp-login)/.test(url);
    const hadToken = Boolean(localStorage.getItem("token"));

    if (status === 401 && hadToken && !isAuthAttempt) {
      localStorage.removeItem("token");
      toast({
        title: "Session expired",
        description: "Please log in again.",
        variant: "destructive",
      });
      if (window.location.pathname !== "/login") {
        // Give the toast a moment to be seen before leaving the page
        setTimeout(() => {
          window.location.href = "/login";
        }, 1200);
      }
    }
    return Promise.reject(error);
  }
);

// Utility function to set or remove the auth token dynamically
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common["Authorization"];
  }
};

export default api;
