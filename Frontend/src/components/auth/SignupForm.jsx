// src/components/auth/SignupForm.jsx

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Loader2, Car, User, ChevronRight, ChevronLeft, ShieldCheck, ShieldAlert } from "lucide-react";
import PasswordInput from "@/components/auth/PasswordInput";
import { toast } from "@/components/ui/use-toast";
import { validateMobile } from "@/lib/validators";

// Verhoeff Algorithm for Aadhaar validation
const vD = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const vP = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
function isValidAadhar(val) {
  const num = val.replace(/\s/g, "");
  if (!/^\d{12}$/.test(num)) return false;
  let c = 0;
  const digits = num.split("").map(Number).reverse();
  for (let i = 0; i < digits.length; i++) c = vD[c][vP[i % 8][digits[i]]];
  return c === 0;
}
function isValidDL(val) {
  const dl = val.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{2}\d{13}$/.test(dl);
}

const SignupForm = () => {
  const { signup, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    if (!loading && isAuthenticated) navigate("/dashboard", { replace: true });
  }, [loading, isAuthenticated, navigate]);
  const [step, setStep] = useState(1); // 1: role, 2: details, 3: vehicle (drivers)
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    aadhar: "",
    userType: "rider",
    // Driver fields
    license: "",
    vehicleType: "car",
    seats: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const selectRole = (type) => {
    setFormData({ ...formData, userType: type });
    setStep(2);
  };

  const handleNext = () => {
    // Validate step 2
    if (!formData.name || !formData.email || !formData.mobile || !formData.password) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    if (formData.password.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    if (!validateMobile(formData.mobile)) {
      toast({ title: "Enter a valid 10-digit mobile number", variant: "destructive" });
      return;
    }

    if (formData.aadhar && !isValidAadhar(formData.aadhar)) {
      toast({ title: "Please enter a valid Aadhaar number or leave it empty", variant: "destructive" });
      return;
    }

    if (formData.userType === "driver") {
      setStep(3);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (formData.userType === "driver" && formData.license && !isValidDL(formData.license)) {
      toast({ title: "Please enter a valid driving licence number", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      await signup(formData);
    } finally {
      setIsLoading(false);
    }
  };

  const totalSteps = formData.userType === "driver" ? 3 : 2;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        <div className="glass-card p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">
              {step === 1
                ? "Join RideBridge"
                : step === 2
                ? "Create Your Account"
                : "Vehicle Details"}
            </h2>
            <p className="text-sm text-slate-400">
              {step === 1
                ? "Start by choosing how you'll use the platform"
                : step === 2
                ? "Fill in your personal information"
                : "Tell us about your vehicle"}
            </p>
          </div>

          {/* Progress */}
          {step > 1 && (
            <div className="flex gap-1.5 mb-6">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-all ${
                    i < step
                      ? "bg-cyan-400"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Step 1: Role Selection */}
          {step === 1 && (
            <div className="space-y-3">
              <button
                onClick={() => selectRole("rider")}
                className="w-full p-5 rounded-xl border border-white/8 bg-white/[0.03] hover:border-cyan-400/30 hover:bg-cyan-400/5 transition-all flex items-center gap-4 group text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-cyan-400/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-cyan-400" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold">I'm a Rider</p>
                  <p className="text-sm text-slate-400">
                    I want to find shared rides on my route
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
              </button>

              <button
                onClick={() => selectRole("driver")}
                className="w-full p-5 rounded-xl border border-white/8 bg-white/[0.03] hover:border-amber-400/30 hover:bg-amber-400/5 transition-all flex items-center gap-4 group text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-400/10 flex items-center justify-center">
                  <Car className="w-6 h-6 text-amber-400" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold">I'm a Driver</p>
                  <p className="text-sm text-slate-400">
                    I have empty seats and want to share rides
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-amber-400 transition-colors" />
              </button>
            </div>
          )}

          {/* Step 2: Personal Info */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Mobile Number</label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 bg-white/5 border border-white/8 rounded-xl text-sm text-slate-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="10-digit number"
                    maxLength="10"
                    className="input-field flex-1"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Aadhaar Number</label>
                <div className="relative">
                  <input
                    type="text"
                    name="aadhar"
                    value={formData.aadhar}
                    onChange={handleChange}
                    placeholder="12-digit Aadhaar number"
                    maxLength="12"
                    className="input-field pr-10"
                  />
                  {formData.aadhar.length > 0 && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {formData.aadhar.length === 12 && isValidAadhar(formData.aadhar) ? (
                        <ShieldCheck className="w-4 h-4 text-green-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  )}
                </div>
                {formData.aadhar.length === 12 && (
                  <p className={`text-[10px] mt-1 ${isValidAadhar(formData.aadhar) ? "text-green-400" : "text-red-400"}`}>
                    {isValidAadhar(formData.aadhar) ? "✓ Valid Aadhaar (Verhoeff checksum passed)" : "✗ Invalid Aadhaar number"}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Password</label>
                <PasswordInput value={formData.password} onChange={handleChange} />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep(1)}
                  className="text-slate-400 hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={isLoading}
                  className="flex-1 bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11 text-sm"
                >
                  {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {formData.userType === "driver"
                    ? "Next: Vehicle Details"
                    : isLoading
                    ? "Creating Account..."
                    : "Create Account"}
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Vehicle Details (Drivers only) */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Driving License
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="license"
                    value={formData.license}
                    onChange={handleChange}
                    placeholder="e.g. DL0420110149646"
                    maxLength="16"
                    className="input-field pr-10"
                  />
                  {formData.license.length > 0 && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {isValidDL(formData.license) ? (
                        <ShieldCheck className="w-4 h-4 text-green-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  )}
                </div>
                {formData.license.length > 3 && (
                  <p className={`text-[10px] mt-1 ${isValidDL(formData.license) ? "text-green-400" : "text-red-400"}`}>
                    {isValidDL(formData.license) ? "✓ Valid DL format" : "✗ Format: 2 letters + 13 digits (e.g. DL0420110149646)"}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Vehicle Type
                </label>
                <select
                  name="vehicleType"
                  value={formData.vehicleType}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="car">Car</option>
                  <option value="bike">Bike</option>
                  <option value="auto">Auto</option>
                  <option value="van">Van</option>
                  <option value="suv">SUV</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Available Seats
                </label>
                <input
                  type="number"
                  name="seats"
                  value={formData.seats}
                  onChange={handleChange}
                  placeholder="Number of seats"
                  min="1"
                  max="10"
                  className="input-field"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep(2)}
                  className="text-slate-400 hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="flex-1 bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11 text-sm"
                >
                  {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {isLoading ? "Creating Account..." : "Create Account"}
                </Button>
              </div>
            </div>
          )}

          {/* Login link */}
          <div className="mt-6 pt-6 border-t border-white/5 text-center">
            <p className="text-sm text-slate-400">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-cyan-400 hover:text-cyan-300 font-medium"
              >
                Log in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupForm;
