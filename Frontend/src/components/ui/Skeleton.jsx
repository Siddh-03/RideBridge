import React from "react";
import { cn } from "@/lib/utils";

export const Skeleton = ({ className }) => (
  <div aria-hidden="true" className={cn("skeleton h-4", className)} />
);

// Placeholder that mirrors the shape of a ride card while results load
export const RideCardSkeleton = () => (
  <div className="glass-card p-5" aria-hidden="true">
    <div className="flex flex-col gap-5 md:flex-row md:items-center">
      <div className="flex-1 space-y-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-6 md:w-64">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
    </div>
  </div>
);

export const ListSkeleton = ({ rows = 3 }) => (
  <div className="space-y-3" role="status" aria-live="polite">
    <span className="sr-only">Loading…</span>
    {Array.from({ length: rows }).map((_, i) => (
      <RideCardSkeleton key={i} />
    ))}
  </div>
);

export default Skeleton;
