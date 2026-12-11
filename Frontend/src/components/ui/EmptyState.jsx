import React from "react";
import { cn } from "@/lib/utils";

// Friendly placeholder for empty lists and failed requests
const EmptyState = ({ icon: Icon, title, description, action, tone = "default", className }) => (
  <div
    className={cn(
      "glass-card flex flex-col items-center px-6 py-12 text-center",
      tone === "error" && "border-red-400/25",
      className
    )}
  >
    {Icon && (
      <div
        className={cn(
          "mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border",
          tone === "error"
            ? "border-red-400/25 bg-red-400/10 text-red-300"
            : "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
        )}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
    )}
    <h3 className="text-lg font-semibold text-white">{title}</h3>
    {description && (
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-400">{description}</p>
    )}
    {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
  </div>
);

export default EmptyState;
