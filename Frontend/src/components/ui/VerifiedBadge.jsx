import React from "react";
import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// Shown next to people whose ID details passed our checks
const VerifiedBadge = ({ label = "Verified", className }) => (
  <span
    className={cn("inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-brand", className)}
    title="ID details checked by RideBridge"
  >
    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
    {label}
  </span>
);

export default VerifiedBadge;
