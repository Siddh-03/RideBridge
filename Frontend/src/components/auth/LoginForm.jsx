// src/components/auth/LoginForm.jsx

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Loader2, Phone, Lock, ArrowRight } from "lucide-react";
import PasswordInput from "@/components/auth/PasswordInput";
import OtpForm from "@/components/auth/OtpForm";

const LoginForm = () => {
  const { login, sendOTP, mobileForOtp, isAuthenticated, loading } = useAuth();
  const [formData, setFormData] = useState({ emailOrMobile: "", password: "" });
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginMode, setLoginMode] = useState("password"); // "password" | "otp"
  const [otpSent, setOtpSent] = useState(false);
  const navigate = useNavigate();

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    if (!loading && isAuthenticated) navigate("/dashboard", { replace: true });
  }, [loading, isAuthenticated, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!formData.emailOrMobile || !formData.password) return;
    setIsLoading(true);
    try {
      await login(formData);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 10) return;
    setIsLoading(true);
    try {
      const success = await sendOTP(phoneNumber);
      if (success) setOtpSent(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="glass-card p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
            <p className="text-sm text-slate-400">
              Log in to your RideBridge account
            </p>
          </div>

          {/* Tab Switch */}
          <div className="flex bg-white/5 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setLoginMode("password");
                setOtpSent(false);
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${
                loginMode === "password"
                  ? "bg-cyan-400 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Lock className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              Password
            </button>
            <button
              type="button"
              onClick={() => setLoginMode("otp")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${
                loginMode === "otp"
                  ? "bg-cyan-400 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Phone className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              OTP
            </button>
          </div>

          {/* Password Login */}
          {loginMode === "password" && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Email or Mobile
                </label>
                <input
                  type="text"
                  name="emailOrMobile"
                  value={formData.emailOrMobile}
                  onChange={handleChange}
                  placeholder="Enter email or mobile number"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Password
                </label>
                <PasswordInput value={formData.password} onChange={handleChange} />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11 text-sm"
              >
                {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {isLoading ? "Logging in..." : "Log In"}
              </Button>
            </form>
          )}

          {/* OTP Login */}
          {loginMode === "otp" && !otpSent && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Mobile Number
                </label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 bg-white/5 border border-white/8 rounded-xl text-sm text-slate-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="Enter 10-digit number"
                    maxLength="10"
                    className="input-field flex-1"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading || phoneNumber.length < 10}
                className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11 text-sm"
              >
                {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {isLoading ? "Sending..." : "Send OTP"}
                {!isLoading && <ArrowRight className="w-4 h-4 ml-2" />}
              </Button>
            </form>
          )}

          {/* OTP Verification */}
          {loginMode === "otp" && otpSent && (
            <OtpForm
              mobile={mobileForOtp || phoneNumber}
              onBack={() => setOtpSent(false)}
            />
          )}

          {/* Divider */}
          <div className="mt-6 pt-6 border-t border-white/5 text-center">
            <p className="text-sm text-slate-400">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/signup")}
                className="text-cyan-400 hover:text-cyan-300 font-medium"
              >
                Sign up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
