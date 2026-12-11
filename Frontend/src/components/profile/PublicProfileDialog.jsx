import React, { useEffect, useState } from "react";
import { CalendarDays, Car, Flag, Quote, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { StarRating } from "@/components/dashboard/Reviews";
import api from "@/lib/api";

// What other members can see about a person before sharing a ride
const PublicProfileDialog = ({ userId, open, onOpenChange }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open || !userId) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    setProfile(null);
    api
      .get(`/users/${userId}/public`)
      .then((res) => !cancelled && setProfile(res.data))
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  const user = profile?.user;
  const stats = profile?.stats;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border-white/10 bg-[#0f1729] text-white">
        <DialogHeader>
          <DialogTitle className="text-left text-lg text-white">
            {user ? user.name : "Member profile"}
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-slate-400">
            {user ? (
              <span className="capitalize">
                {user.userType}
                {memberSince ? ` · Member since ${memberSince}` : ""}
              </span>
            ) : (
              "Ratings and history on RideBridge"
            )}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-4" role="status">
            <span className="sr-only">Loading profile…</span>
            <Skeleton className="h-20 w-20 rounded-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {error && (
          <p className="py-6 text-center text-sm text-slate-300" role="alert">
            We couldn't load this profile. Please try again later.
          </p>
        )}

        {user && stats && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <UserAvatar user={user} size="xl" />
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                  {user.aadharVerified && <VerifiedBadge label="Aadhaar verified" />}
                  {user.licenseVerified && <VerifiedBadge label="Licence verified" />}
                  {!user.aadharVerified && !user.licenseVerified && (
                    <span className="badge badge-amber">ID not verified</span>
                  )}
                </div>
                {user.userType === "driver" && user.vehicleType && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm capitalize text-slate-300">
                    <Car className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {user.vehicleType === "suv" ? "SUV" : user.vehicleType}
                    {user.seats ? ` · ${user.seats} seats` : ""}
                  </p>
                )}
              </div>
            </div>

            {user.bio && <p className="text-sm leading-relaxed text-slate-200">{user.bio}</p>}

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <dt className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide text-slate-400">
                  <Star className="h-3 w-3" aria-hidden="true" /> Rating
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-white">
                  {stats.reviewCount > 0 && stats.averageRating ? stats.averageRating.toFixed(1) : "New"}
                </dd>
                <dd className="text-[11px] text-slate-400">
                  {stats.reviewCount} review{stats.reviewCount !== 1 ? "s" : ""}
                </dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <dt className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide text-slate-400">
                  <Flag className="h-3 w-3" aria-hidden="true" /> Trips
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-white">{stats.tripsCompleted}</dd>
                <dd className="text-[11px] text-slate-400">completed</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <dt className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide text-slate-400">
                  <CalendarDays className="h-3 w-3" aria-hidden="true" /> Rides
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-white">{stats.ridesOffered}</dd>
                <dd className="text-[11px] text-slate-400">offered</dd>
              </div>
            </dl>

            <section aria-labelledby="public-reviews-title">
              <h3 id="public-reviews-title" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <Quote className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                Recent reviews
              </h3>
              {profile.reviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
                  No reviews yet — this member is new to RideBridge.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {profile.reviews.map((review) => (
                    <li key={review._id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <UserAvatar user={review.reviewer} size="xs" />
                          <span className="truncate text-sm font-medium text-white">
                            {review.reviewer?.name || "RideBridge user"}
                          </span>
                        </span>
                        <StarRating rating={review.rating} size="h-3.5 w-3.5" />
                      </div>
                      {review.comment && <p className="text-sm text-slate-300">{review.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PublicProfileDialog;
