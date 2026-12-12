import React, { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";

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
    <div className="space-y-5">
      {/* Back button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="text-link flex items-center text-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Change number
        </button>
      )}

      <div>
        <p className="text-[15px] text-soft">
          Enter the 6-digit code sent to{" "}
          <span className="tnum font-semibold text-ink">+91 {mobile}</span>
        </p>
        {/* Expiry timer */}
        {!expired ? (
          <p className="mt-1 text-sm text-soft">
            Code expires in{" "}
            <span className={`tnum ${expiryTimer <= 30 ? "font-semibold text-danger" : "text-ink"}`}>
              {expiryMinutes}:{expirySeconds.toString().padStart(2, "0")}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm font-semibold text-danger">
            That code has expired. Send a new one.
          </p>
        )}
      </div>

      {/* OTP Input Boxes */}
      <div className="flex gap-2" onPaste={handlePaste} role="group" aria-label="6-digit verification code">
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
            className={`tnum h-12 w-11 rounded-md border text-center text-lg font-bold focus:border-brand focus:shadow-[0_0_0_3px_#cfe6dc] focus:outline-none ${
              expired
                ? "cursor-not-allowed border-line bg-surface text-soft"
                : digit
                ? "border-ink bg-white text-ink"
                : "border-[#c3cbc6] bg-white text-ink"
            }`}
          />
        ))}
      </div>

      {/* Verify Button */}
      <Button
        onClick={handleVerify}
        variant="brand"
        className="w-full text-base"
        disabled={otpString.length !== 6 || isVerifying || expired}
      >
        {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {isVerifying ? "Verifying…" : expired ? "Code expired" : "Verify code"}
      </Button>

      {/* Resend */}
      <div>
        {resendCooldown > 0 && !expired ? (
          <p className="text-sm text-soft">
            You can ask for a new code in <span className="tnum font-semibold text-ink">{resendCooldown}s</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-link flex items-center gap-1.5 text-sm"
          >
            {isResending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isResending ? "Sending…" : "Send a new code"}
          </button>
        )}
      </div>
    </div>
  );
};

export default OtpForm;
