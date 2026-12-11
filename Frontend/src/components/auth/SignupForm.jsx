// src/components/auth/SignupForm.jsx

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Loader2, Car, User, ChevronRight, ChevronLeft, ShieldCheck, ShieldAlert } from "lucide-react";
import PasswordInput from "@/components/auth/PasswordInput";
import AuthLayout from "@/components/auth/AuthLayout";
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

const headings = {
  1: { title: "Join RideBridge", subtitle: "Start by choosing how you'll use the platform" },
  2: { title: "Create your account", subtitle: "Tell us who you are" },
  3: { title: "Your vehicle", subtitle: "Riders see this when they look at your rides" },
};

const SignupForm = () => {
  const { signup, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: role, 2: details, 3: vehicle (drivers)
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    if (!loading && isAuthenticated) navigate("/dashboard", { replace: true });
  }, [loading, isAuthenticated, navigate]);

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

  const isDriver = formData.userType === "driver";
  const totalSteps = isDriver ? 3 : 2;

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "mobile") value = value.replace(/\D/g, "").slice(0, 10);
    if (name === "aadhar") value = value.replace(/\D/g, "").slice(0, 12);
    if (name === "license") value = value.toUpperCase().slice(0, 16);
    setFormData({ ...formData, [name]: value });
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const selectRole = (type) => {
    setFormData({ ...formData, userType: type });
    setStep(2);
  };

  const validateDetails = () => {
    const next = {};
    if (!formData.name.trim()) next.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) next.email = "Enter a valid email address.";
    if (!validateMobile(formData.mobile)) next.mobile = "Enter a valid 10-digit mobile number.";
    if (formData.aadhar && !isValidAadhar(formData.aadhar)) {
      next.aadhar = "This doesn't look like a valid Aadhaar number. Check it or leave it empty.";
    }
    if (formData.password.length < 6) next.password = "Use at least 6 characters.";
    return next;
  };

  const validateVehicle = () => {
    const next = {};
    if (formData.license && !isValidDL(formData.license)) {
      next.license = "Use 2 letters followed by 13 digits, e.g. DL0420110149646.";
    }
    const seats = Number(formData.seats);
    if (formData.seats !== "" && (!Number.isInteger(seats) || seats < 1 || seats > 8)) {
      next.seats = "Enter between 1 and 8 seats.";
    }
    return next;
  };

  const submit = async () => {
    setIsLoading(true);
    try {
      await signup({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    const next = validateDetails();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (isDriver) setStep(3);
    else submit();
  };

  const handleVehicleSubmit = (e) => {
    e.preventDefault();
    const next = validateVehicle();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    submit();
  };

  const fieldProps = (name) => ({
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `signup-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    errors[name] ? (
      <p id={`signup-${name}-error`} className="field-error" role="alert">
        {errors[name]}
      </p>
    ) : null;

  const aadhaarOk = formData.aadhar.length === 12 && isValidAadhar(formData.aadhar);
  const licenceOk = isValidDL(formData.license);

  return (
    <>
      <Helmet>
        <title>Sign up - RideBridge</title>
      </Helmet>
      <AuthLayout
        title={headings[step].title}
        subtitle={headings[step].subtitle}
        footer={
          <>
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-cyan-300 hover:text-cyan-200">
              Log in
            </Link>
          </>
        }
      >
        {/* Progress */}
        {step > 1 && (
          <div className="mb-6">
            <p className="mb-2 text-xs font-medium text-slate-400">
              Step {step} of {totalSteps} · Signing up as a{" "}
              <span className="capitalize text-cyan-300">{formData.userType}</span>
            </p>
            <div
              className="flex gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={totalSteps}
              aria-valuenow={step}
              aria-label="Sign-up progress"
            >
              {Array.from({ length: totalSteps }).map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i < step ? "bg-cyan-400" : "bg-white/10"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Role selection */}
        {step === 1 && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => selectRole("rider")}
              className="group flex w-full items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-left transition-colors hover:border-cyan-400/40 hover:bg-cyan-400/5"
            >
              <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                <User className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-white">I'm a rider</span>
                <span className="block text-sm text-slate-400">I want to find shared rides on my route</span>
              </span>
              <ChevronRight className="h-5 w-5 text-slate-400 transition-colors group-hover:text-cyan-300" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => selectRole("driver")}
              className="group flex w-full items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-left transition-colors hover:border-amber-400/40 hover:bg-amber-400/5"
            >
              <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300">
                <Car className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-white">I'm a driver</span>
                <span className="block text-sm text-slate-400">I have empty seats and want to share rides</span>
              </span>
              <ChevronRight className="h-5 w-5 text-slate-400 transition-colors group-hover:text-amber-300" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Step 2: Personal info */}
        {step === 2 && (
          <form onSubmit={handleDetailsSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="signup-name" className="field-label">Full name</label>
              <input
                id="signup-name"
                type="text"
                name="name"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="As on your ID"
                className="input-field"
                {...fieldProps("name")}
              />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor="signup-email" className="field-label">Email</label>
              <input
                id="signup-email"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="input-field"
                {...fieldProps("email")}
              />
              {fieldError("email")}
            </div>
            <div>
              <label htmlFor="signup-mobile" className="field-label">Mobile number</label>
              <div className="flex gap-2">
                <span className="flex items-center rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-slate-300">
                  +91
                </span>
                <input
                  id="signup-mobile"
                  type="tel"
                  inputMode="numeric"
                  name="mobile"
                  autoComplete="tel-national"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="10-digit number"
                  className="input-field flex-1"
                  {...fieldProps("mobile")}
                />
              </div>
              {fieldError("mobile")}
            </div>
            <div>
              <label htmlFor="signup-aadhar" className="field-label">
                Aadhaar number <span className="text-slate-400">(optional)</span>
              </label>
              <div className="relative">
                <input
                  id="signup-aadhar"
                  type="text"
                  inputMode="numeric"
                  name="aadhar"
                  autoComplete="off"
                  value={formData.aadhar}
                  onChange={handleChange}
                  placeholder="12 digits"
                  className="input-field pr-10"
                  {...fieldProps("aadhar")}
                />
                {formData.aadhar.length === 12 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {aadhaarOk ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden="true" />
                    )}
                  </span>
                )}
              </div>
              {fieldError("aadhar") ||
                (aadhaarOk ? (
                  <p className="field-hint !text-emerald-300">Looks valid — your profile will show a verified badge.</p>
                ) : (
                  <p className="field-hint">Adding it earns a verified badge, which helps others trust you.</p>
                ))}
            </div>
            <div>
              <label htmlFor="signup-password" className="field-label">Password</label>
              <PasswordInput
                id="signup-password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={handleChange}
                {...fieldProps("password")}
              />
              {fieldError("password")}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="quiet" onClick={() => setStep(1)} className="h-12" disabled={isLoading}>
                <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Back
              </Button>
              <Button type="submit" variant="brand" disabled={isLoading} className="h-12 flex-1 text-base">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {isDriver ? "Next: vehicle details" : isLoading ? "Creating account…" : "Create account"}
              </Button>
            </div>
          </form>
        )}

        {/* Step 3: Vehicle details (drivers only) */}
        {step === 3 && (
          <form onSubmit={handleVehicleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="signup-license" className="field-label">
                Driving licence number <span className="text-slate-400">(optional)</span>
              </label>
              <div className="relative">
                <input
                  id="signup-license"
                  type="text"
                  name="license"
                  autoComplete="off"
                  value={formData.license}
                  onChange={handleChange}
                  placeholder="e.g. DL0420110149646"
                  className="input-field pr-10"
                  {...fieldProps("license")}
                />
                {formData.license.length > 3 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {licenceOk ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden="true" />
                    )}
                  </span>
                )}
              </div>
              {fieldError("license") || (
                <p className="field-hint">2 letters followed by 13 digits. A valid number adds a verified badge.</p>
              )}
            </div>
            <div>
              <label htmlFor="signup-vehicleType" className="field-label">Vehicle type</label>
              <select
                id="signup-vehicleType"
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
              <label htmlFor="signup-seats" className="field-label">Passenger seats</label>
              <input
                id="signup-seats"
                type="number"
                inputMode="numeric"
                name="seats"
                value={formData.seats}
                onChange={handleChange}
                placeholder="Seats you can offer"
                min="1"
                max="8"
                className="input-field"
                {...fieldProps("seats")}
              />
              {fieldError("seats")}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="quiet" onClick={() => setStep(2)} className="h-12" disabled={isLoading}>
                <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Back
              </Button>
              <Button type="submit" variant="brand" disabled={isLoading} className="h-12 flex-1 text-base">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {isLoading ? "Creating account…" : "Create account"}
              </Button>
            </div>
          </form>
        )}
      </AuthLayout>
    </>
  );
};

export default SignupForm;
