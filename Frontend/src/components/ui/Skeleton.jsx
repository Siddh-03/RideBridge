import React from "react";
import { cn } from "@/lib/utils";

export const Skeleton = ({ className }) => (
  <div aria-hidden="true" className={cn("skeleton h-4", className)} />
);

// Placeholder with the shape of a ride row while results load
export const RideCardSkeleton = () => (
  <div className="flex items-center gap-5 py-5" aria-hidden="true">
    <Skeleton className="h-7 w-16" />
    <div className="flex-1 space-y-2.5">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
    </div>
    <Skeleton className="hidden h-10 w-28 sm:block" />
  </div>
);

export const ListSkeleton = ({ rows = 3 }) => (
  <div className="rows" role="status" aria-live="polite">
    <span className="sr-only">Loading…</span>
    {Array.from({ length: rows }).map((_, i) => (
      <RideCardSkeleton key={i} />
    ))}
  </div>
);

export default Skeleton;
