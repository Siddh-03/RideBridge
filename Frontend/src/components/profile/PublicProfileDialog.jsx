import React, { useEffect, useState } from "react";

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
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{user ? user.name : "Member profile"}</DialogTitle>
          <DialogDescription>
            {user ? (
              <span>
                <span className="capitalize">{user.userType}</span>
                {memberSince ? `, member since ${memberSince}` : ""}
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
          <p className="py-4 text-[15px] text-soft" role="alert">
            We couldn't load this profile. Please try again later.
          </p>
        )}

        {user && stats && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <UserAvatar user={user} size="xl" />
              <div className="min-w-0">
                <div className="flex flex-col items-start gap-1">
                  {user.aadharVerified && <VerifiedBadge label="Aadhaar verified" />}
                  {user.licenseVerified && <VerifiedBadge label="Licence verified" />}
                  {!user.aadharVerified && !user.licenseVerified && (
                    <span className="badge badge-amber">ID not verified</span>
                  )}
                </div>
                {user.userType === "driver" && user.vehicleType && (
                  <p className="mt-1.5 text-sm text-soft">
                    Drives {user.vehicleType === "suv" ? "an SUV" : `a ${user.vehicleType}`}
                    {user.seats ? `, ${user.seats} seats` : ""}
                  </p>
                )}
              </div>
            </div>

            {user.bio && <p className="text-[15px] leading-relaxed text-ink">{user.bio}</p>}

            <dl className="grid grid-cols-3 border-y border-line">
              <div className="py-3 pr-3">
                <dt className="text-sm text-soft">Rating</dt>
                <dd className="tnum text-xl font-bold text-ink">
                  {stats.reviewCount > 0 && stats.averageRating ? stats.averageRating.toFixed(1) : "New"}
                </dd>
                <dd className="tnum text-[13px] text-soft">
                  {stats.reviewCount} review{stats.reviewCount !== 1 ? "s" : ""}
                </dd>
              </div>
              <div className="border-l border-line px-3 py-3">
                <dt className="text-sm text-soft">Trips</dt>
                <dd className="tnum text-xl font-bold text-ink">{stats.tripsCompleted}</dd>
                <dd className="text-[13px] text-soft">completed</dd>
              </div>
              <div className="border-l border-line py-3 pl-3">
                <dt className="text-sm text-soft">Rides</dt>
                <dd className="tnum text-xl font-bold text-ink">{stats.ridesOffered}</dd>
                <dd className="text-[13px] text-soft">offered</dd>
              </div>
            </dl>

            <section aria-labelledby="public-reviews-title">
              <h3 id="public-reviews-title" className="text-base font-bold text-ink">
                Recent reviews
              </h3>
              {profile.reviews.length === 0 ? (
                <p className="mt-1 text-[15px] text-soft">No reviews yet. This member is new to RideBridge.</p>
              ) : (
                <ul className="rows mt-1">
                  {profile.reviews.map((review) => (
                    <li key={review._id} className="py-3">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <UserAvatar user={review.reviewer} size="xs" />
                          <span className="truncate text-sm font-semibold text-ink">
                            {review.reviewer?.name || "RideBridge user"}
                          </span>
                        </span>
                        <StarRating rating={review.rating} size="h-3.5 w-3.5" />
                      </div>
                      {review.comment && <p className="text-[15px] leading-relaxed text-ink">{review.comment}</p>}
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
