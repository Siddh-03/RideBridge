import React from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// Shown next to people whose ID details passed our checks
const VerifiedBadge = ({ label = "Verified", className }) => (
  <span className={cn("badge badge-green", className)} title="ID details checked by RideBridge">
    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
    {label}
  </span>
);

export default VerifiedBadge;
