import React from "react";
import { cn } from "@/lib/utils";

// Plain note for empty lists and failed requests. The icon is only shown for
// errors, where it helps the message stand out from an ordinary empty list.
const EmptyState = ({ icon: Icon, title, description, action, tone = "default", className }) => (
  <div
    className={cn(
      "rounded-lg border px-5 py-6",
      tone === "error" ? "border-danger/40 bg-danger-tint" : "border-line bg-surface",
      className
    )}
  >
    <h3 className="flex items-center gap-2 text-base font-bold text-ink">
      {Icon && tone === "error" && <Icon className="h-[18px] w-[18px] text-danger" aria-hidden="true" />}
      {title}
    </h3>
    {description && (
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-soft">{description}</p>
    )}
    {action && <div className="mt-4 flex flex-wrap gap-3">{action}</div>}
  </div>
);

export default EmptyState;
