// src/components/auth/LoginForm.jsx

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Helmet } from "react-helmet";
import PasswordInput from "@/components/auth/PasswordInput";
import OtpForm from "@/components/auth/OtpForm";
import AuthLayout from "@/components/auth/AuthLayout";

const LoginForm = () => {
  const { login, sendOTP, mobileForOtp, isAuthenticated, loading } = useAuth();
  const [formData, setFormData] = useState({ emailOrMobile: "", password: "" });
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginMode, setLoginMode] = useState("password"); // "password" | "otp"
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Where to go after signing in (e.g. back to the search the visitor was on)
  const next = searchParams.get("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  // Already signed in? Skip the form.
  useEffect(() => {
    if (!loading && isAuthenticated) navigate(safeNext, { replace: true });
  }, [loading, isAuthenticated, navigate, safeNext]);

  const handleChange = (e) => {
    setError("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!formData.emailOrMobile.trim() || !formData.password) {
      setError("Enter your email or mobile number and your password.");
      return;
    }
    setIsLoading(true);
    try {
      await login(
        { emailOrMobile: formData.emailOrMobile.trim(), password: formData.password },
        safeNext
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setIsLoading(true);
    try {
      const success = await sendOTP(phoneNumber);
      if (success) setOtpSent(true);
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (mode) => {
    setLoginMode(mode);
    setOtpSent(false);
    setError("");
  };


  return (
    <>
      <Helmet>
        <title>Log in - RideBridge</title>
      </Helmet>
      <AuthLayout
        title="Log in"
        subtitle="Manage your rides, requests and bookings."
        footer={
          <>
            New to RideBridge?{" "}
            <Link to="/signup" className="text-link">
              Create an account
            </Link>
          </>
        }
      >
        {/* Sign-in method */}
        <div className="tabbar mb-5" role="tablist" aria-label="Sign-in method">
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === "password"}
            onClick={() => switchMode("password")}
            className="tab"
          >
            Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === "otp"}
            onClick={() => switchMode("otp")}
            className="tab"
          >
            Mobile OTP
          </button>
        </div>

        {error && (
          <p className="mb-4 rounded-md bg-danger-tint px-3 py-2 text-[15px] font-medium text-danger-hover" role="alert">
            {error}
          </p>
        )}

        {/* Password login */}
        {loginMode === "password" && (
          <form onSubmit={handlePasswordLogin} className="space-y-4" noValidate>
            <div>
              <label htmlFor="emailOrMobile" className="field-label">
                Email or mobile number
              </label>
              <input
                id="emailOrMobile"
                type="text"
                name="emailOrMobile"
                autoComplete="username"
                value={formData.emailOrMobile}
                onChange={handleChange}
                placeholder="you@example.com or 98765 43210"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <PasswordInput value={formData.password} onChange={handleChange} />
            </div>

            <Button type="submit" variant="brand" disabled={isLoading} className="w-full text-base">
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isLoading ? "Logging in…" : "Log in"}
            </Button>
          </form>
        )}

        {/* OTP login */}
        {loginMode === "otp" && !otpSent && (
          <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
            <div>
              <label htmlFor="otp-mobile" className="field-label">
                Mobile number
              </label>
              <div className="flex gap-2">
                <span className="tnum flex items-center rounded-md border border-[#c3cbc6] bg-surface px-3 text-[15px] text-soft">
                  +91
                </span>
                <input
                  id="otp-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phoneNumber}
                  onChange={(e) => {
                    setError("");
                    setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                  }}
                  placeholder="10-digit number"
                  className="input-field flex-1"
                />
              </div>
              <p className="field-hint">We'll text you a 6-digit code to confirm it's you.</p>
            </div>

            <Button
              type="submit"
              variant="brand"
              disabled={isLoading || phoneNumber.length < 10}
              className="w-full text-base"
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isLoading ? "Sending…" : "Send code"}
            </Button>
          </form>
        )}

        {/* OTP verification */}
        {loginMode === "otp" && otpSent && (
          <OtpForm
            mobile={mobileForOtp || phoneNumber}
            onBack={() => setOtpSent(false)}
            redirectTo={safeNext}
          />
        )}
      </AuthLayout>
    </>
  );
};

export default LoginForm;
