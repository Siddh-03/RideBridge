import React from "react";
import { cn } from "@/lib/utils";

// The RideBridge mark: a bridge on the brand green
export const LogoMark = ({ className }) => (
  <svg viewBox="0 0 64 64" className={cn("h-8 w-8", className)} aria-hidden="true">
    <rect width="64" height="64" rx="12" fill="#0f6b4f" />
    <path d="M10 40c7-17 37-17 44 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    <path d="M8 44h48" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    <path d="M22 31v13M32 27v17M42 31v13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

const Logo = ({ className, markClassName, textClassName }) => (
  <span className={cn("flex items-center gap-2", className)}>
    <LogoMark className={markClassName} />
    <span className={cn("text-lg font-bold text-ink", textClassName)}>RideBridge</span>
  </span>
);

export default Logo;
