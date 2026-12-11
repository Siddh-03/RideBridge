import React from "react";
import { cn } from "@/lib/utils";

// The RideBridge mark: a bridge on the brand colour
export const LogoMark = ({ className }) => (
  <svg viewBox="0 0 64 64" className={cn("h-9 w-9", className)} aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#22d3ee" />
    <path d="M10 40c7-17 37-17 44 0" fill="none" stroke="#0a0e17" strokeWidth="5" strokeLinecap="round" />
    <path d="M8 44h48" stroke="#0a0e17" strokeWidth="5" strokeLinecap="round" />
    <path d="M22 31v13M32 27v17M42 31v13" stroke="#0a0e17" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

const Logo = ({ className, markClassName, textClassName }) => (
  <span className={cn("flex items-center gap-2.5", className)}>
    <LogoMark className={markClassName} />
    <span className={cn("font-display text-xl font-bold tracking-tight text-white", textClassName)}>
      Ride<span className="text-cyan-400">Bridge</span>
    </span>
  </span>
);

export default Logo;
