import React, { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, RefreshCw } from "lucide-react";

const OTP_EXPIRY_SECONDS = 120; // 2 minute expiry display
const RESEND_COOLDOWN = 30;

const OtpForm = ({ mobile, onBack, redirectTo }) => {
  const { verifyOTP, sendOTP } = useAuth();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN);
  const [expiryTimer, setExpiryTimer] = useState(OTP_EXPIRY_SECONDS);
  const [expired, setExpired] = useState(false);
  const inputRefs = useRef([]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // OTP expiry timer (2 minutes)
  useEffect(() => {
    if (expiryTimer <= 0) {
      setExpired(true);
      return;
    }
    const timer = setInterval(() => {
      setExpiryTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiryTimer]);

  // Focus first input
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Auto-submit when all 6 digits entered
  const handleAutoSubmit = useCallback(
    async (otpDigits) => {
      const otpString = otpDigits.join("");
      if (otpString.length !== 6 || isVerifying || expired) return;

      setIsVerifying(true);
      try {
        await verifyOTP(otpString, redirectTo);
      } finally {
        setIsVerifying(false);
      }
    },
    [verifyOTP, isVerifying, expired, redirectTo]
  );

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-focus next
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when last digit entered
    if (value && index === 5) {
      handleAutoSubmit(newOtp);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split("");
      setOtp(digits);
      inputRefs.current[5]?.focus();
      // Auto-submit pasted OTP
      handleAutoSubmit(digits);
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join("");
    if (otpString.length !== 6 || expired) return;

    setIsVerifying(true);
    try {
      await verifyOTP(otpString, redirectTo);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    try {
      const success = await sendOTP(mobile);
      if (success) {
        setResendCooldown(RESEND_COOLDOWN);
        setExpiryTimer(OTP_EXPIRY_SECONDS);
        setExpired(false);
        setOtp(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } finally {
      setIsResending(false);
    }
  };

  const otpString = otp.join("");
  const expiryMinutes = Math.floor(expiryTimer / 60);
  const expirySeconds = expiryTimer % 60;

  return (
    <div className="space-y-6">
      {/* Back button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center text-sm text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Change number
        </button>
      )}

      <div className="text-center">
        <p className="text-sm text-slate-400">
          Enter the 6-digit code sent to{" "}
          <span className="text-white font-medium">+91 {mobile}</span>
        </p>
        {/* Expiry timer */}
        {!expired ? (
          <p className="text-xs text-slate-400 mt-1">
            Code expires in{" "}
            <span className={expiryTimer <= 30 ? "text-red-400 font-medium" : "text-slate-300"}>
              {expiryMinutes}:{expirySeconds.toString().padStart(2, "0")}
            </span>
          </p>
        ) : (
          <p className="text-xs text-red-400 mt-1 font-medium">
            Code expired — please resend
          </p>
        )}
      </div>

      {/* OTP Input Boxes */}
      <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={handlePaste} role="group" aria-label="6-digit verification code">
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${index + 1}`}
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            disabled={expired}
            className={`w-10 h-12 sm:w-11 text-center text-lg font-semibold rounded-xl border transition-all focus:outline-none ${
              expired
                ? "bg-white/5 border-white/5 text-slate-500 cursor-not-allowed"
                : digit
                ? "bg-cyan-400/10 border-cyan-400/30 text-white"
                : "bg-white/5 border-white/10 text-white"
            } focus:border-cyan-400 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.1)]`}
          />
        ))}
      </div>

      {/* Verify Button */}
      <Button
        onClick={handleVerify}
        variant="brand"
        className="h-12 w-full text-base"
        disabled={otpString.length !== 6 || isVerifying || expired}
      >
        {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {isVerifying ? "Verifying..." : expired ? "Code Expired" : "Verify OTP"}
      </Button>

      {/* Resend */}
      <div className="text-center">
        {resendCooldown > 0 && !expired ? (
          <p className="text-sm text-slate-400">
            Resend code in{" "}
            <span className="text-slate-300 font-medium">{resendCooldown}s</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-sm text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1.5 mx-auto"
          >
            {isResending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            {isResending ? "Sending..." : "Resend OTP"}
          </button>
        )}
      </div>
    </div>
  );
};

export default OtpForm;
