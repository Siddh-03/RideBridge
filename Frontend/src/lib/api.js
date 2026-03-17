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
    if (error.response && error.response.status === 401) {
      // Handle unauthorized access (e.g., expired token)
      localStorage.removeItem("token");
      window.location.href = "/login";
      toast({
        title: "Session Expired",
        description: "Please log in again.",
        variant: "destructive",
      });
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
