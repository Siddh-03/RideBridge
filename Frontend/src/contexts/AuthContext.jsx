// src/contexts/AuthContext.jsx

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/use-toast";
import api from "../lib/api";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [otpData, setOtpData] = useState(null); // Firebase confirmationResult
  const [mobileForOtp, setMobileForOtp] = useState("");
  const navigate = useNavigate();

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const res = await api.get("/auth/me");
        setUser(res.data);
      } catch (err) {
        console.error("Failed to load user", err);
        // Only drop the token when the server rejected it; a network blip
        // should not log the user out.
        if (err.response?.status === 401 || err.response?.status === 404) {
          localStorage.removeItem("token");
        }
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Only follow in-app paths, never an absolute URL passed in a link
  const safePath = (path) =>
    typeof path === "string" && path.startsWith("/") && !path.startsWith("//")
      ? path
      : "/dashboard";

  const signup = async (formData, redirectTo) => {
    try {
      const res = await api.post("/auth/register", formData);
      localStorage.setItem("token", res.data.token);
      await loadUser();
      toast({
        title: "Account Created",
        description: `Welcome, ${res.data.name}!`,
      });
      navigate(safePath(redirectTo));
    } catch (err) {
      const errorMessage = err.response
        ? err.response.data?.message || "An unexpected error occurred."
        : "We couldn't reach the server. Check your connection and try again.";
      toast({
        title: "Signup Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const login = async ({ emailOrMobile, password }, redirectTo) => {
    try {
      const res = await api.post("/auth/login", { emailOrMobile, password });
      localStorage.setItem("token", res.data.token);
      await loadUser();
      toast({ title: "Login Successful" });
      navigate(safePath(redirectTo));
    } catch (err) {
      const errorMessage = err.response
        ? err.response.data?.message || "Invalid credentials."
        : "We couldn't reach the server. Check your connection and try again.";
      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // ========== OTP Functions ==========

  const sendOTP = async (phoneNumber) => {
    try {
      // Firebase is only needed for OTP login, so load it on demand
      const [{ auth }, { RecaptchaVerifier, signInWithPhoneNumber }] = await Promise.all([
        import("@/firebase"),
        import("firebase/auth"),
      ]);

      // Always clear old verifier first
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (e) {
          // ignore clear errors
        }
        window.recaptchaVerifier = null;
      }

      // Remove any leftover reCAPTCHA widgets from DOM
      const existingWidgets = document.querySelectorAll('.grecaptcha-badge, iframe[src*="recaptcha"]');
      existingWidgets.forEach((el) => {
        if (el.parentNode) el.parentNode.removeChild(el);
      });

      // Ensure container exists and is empty
      let container = document.getElementById("recaptcha-container");
      if (container) container.innerHTML = "";

      // Create fresh verifier every time
      window.recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
        size: "invisible",
        callback: () => {},
        "expired-callback": () => {
          // Token expired, will be recreated on next attempt
          window.recaptchaVerifier = null;
        },
      });

      const appVerifier = window.recaptchaVerifier;

      // Ensure phone number has country code
      const formattedPhone = phoneNumber.startsWith("+")
        ? phoneNumber
        : `+91${phoneNumber}`;

      const confirmationResult = await signInWithPhoneNumber(
        auth,
        formattedPhone,
        appVerifier
      );

      setOtpData(confirmationResult);
      setMobileForOtp(phoneNumber);

      toast({
        title: "OTP Sent",
        description: `A verification code has been sent to ${formattedPhone}`,
      });

      return true;
    } catch (error) {
      console.error("OTP Send Error:", error);

      // Reset recaptcha on error
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (e) {}
        window.recaptchaVerifier = null;
      }

      toast({
        title: "Failed to Send OTP",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const verifyOTP = async (otpCode, redirectTo) => {
    if (!otpData) {
      toast({
        title: "Error",
        description: "Please request an OTP first.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await otpData.confirm(otpCode);
      const firebaseIdToken = await result.user.getIdToken();

      // Send to our backend for JWT
      const res = await api.post("/auth/otp-login", { firebaseIdToken });
      localStorage.setItem("token", res.data.token);
      await loadUser();

      // Clear OTP state
      setOtpData(null);
      setMobileForOtp("");

      toast({ title: "Login Successful" });
      navigate(safePath(redirectTo));
    } catch (error) {
      console.error("OTP Verify Error:", error);
      toast({
        title: "Invalid OTP",
        description: "The code you entered is incorrect. Please try again.",
        variant: "destructive",
      });
    }
  };

  const clearOtpState = () => {
    setOtpData(null);
    setMobileForOtp("");
    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
      } catch (e) {
        // the widget may already be gone; nothing to clean up
      }
      window.recaptchaVerifier = null;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    clearOtpState();
    toast({ title: "Logged Out" });
    navigate("/login");
  };

  const updateUser = async (profileData) => {
    try {
      const res = await api.put("/users/profile", profileData);
      // Merge so fields the endpoint does not echo back are kept
      setUser((prev) => ({ ...prev, ...res.data }));
      toast({
        title: "Profile Updated",
        description: "Your information has been saved.",
      });
      return true;
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || "Could not update profile.";
      toast({
        title: "Update Failed",
        description: errorMessage,
        variant: "destructive",
      });
      return false;
    }
  };

  // Update a few fields of the signed-in user without a round trip
  const patchUser = useCallback((fields) => {
    setUser((prev) => (prev ? { ...prev, ...fields } : prev));
  }, []);

  const value = {
    user,
    loading,
    refreshUser: loadUser,
    patchUser,
    isAuthenticated: !!user,
    signup,
    login,
    logout,
    updateUser,
    // OTP
    sendOTP,
    verifyOTP,
    otpData,
    mobileForOtp,
    clearOtpState,
  };

  return (
    <AuthContext.Provider value={value}>
      <div id="recaptcha-container"></div>
      {children}
    </AuthContext.Provider>
  );
};
