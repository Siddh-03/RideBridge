import React from "react";
import { cn } from "@/lib/utils";

const sizes = {
  xs: "w-6 h-6 text-[11px]",
  sm: "w-8 h-8 text-sm",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-xl",
  xl: "w-20 h-20 text-3xl",
};

// Initial-based avatar used wherever a person is shown
const UserAvatar = ({ name, size = "md", className }) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-flex flex-shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/15 font-semibold text-cyan-300",
      sizes[size] || sizes.md,
      className
    )}
  >
    {name?.trim()?.charAt(0)?.toUpperCase() || "?"}
  </span>
);

export default UserAvatar;
