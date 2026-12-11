import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import UserAvatar from "@/components/ui/UserAvatar";
import { Skeleton } from "@/components/ui/Skeleton";

export const StarRating = ({ rating = 0, size = "h-4 w-4" }) => (
  <div className="flex items-center gap-0.5" role="img" aria-label={`${Number(rating).toFixed(1)} out of 5 stars`}>
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`${size} ${i < Math.round(rating) ? "fill-current text-amber-400" : "text-slate-600"}`}
        aria-hidden="true"
      />
    ))}
  </div>
);

const ReviewCard = ({ review }) => (
  <li className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
    <div className="mb-2 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <UserAvatar name={review?.reviewer?.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{review?.reviewer?.name || "RideBridge user"}</p>
          <p className="text-xs text-slate-400">
            {review?.createdAt
              ? new Date(review.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : ""}
          </p>
        </div>
      </div>
      <StarRating rating={review?.rating || 0} />
    </div>
    {review?.comment && <p className="text-sm leading-relaxed text-slate-300">{review.comment}</p>}
  </li>
);

const Reviews = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    api
      .get(`/reviews/${userId}`)
      .then((res) => {
        if (cancelled) return;
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating || 0);
        setReviewCount(res.data.reviewCount || 0);
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="glass-card space-y-4 p-6" role="status">
        <span className="sr-only">Loading reviews…</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  // How many reviews gave each star count, 5 down to 1
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => Math.round(r.rating) === stars).length,
  }));

  return (
    <div className="glass-card p-5 sm:p-6">
      <h2 className="mb-5 text-lg font-semibold text-white">Reviews &amp; ratings</h2>

      {error ? (
        <p className="py-6 text-center text-sm text-slate-400">
          We couldn't load your reviews right now. Please try again later.
        </p>
      ) : reviewCount === 0 ? (
        <div className="py-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
            <Star className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="font-semibold text-white">No reviews yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-400">
            After a shared trip, the people you travelled with can rate the ride. Their reviews appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-6 rounded-xl border border-white/10 bg-white/[0.03] p-5 sm:flex-row sm:items-center">
            <div className="text-center sm:w-40">
              <p className="font-display text-5xl font-extrabold text-white">{averageRating.toFixed(1)}</p>
              <div className="mt-2 flex justify-center">
                <StarRating rating={averageRating} />
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                {reviewCount} review{reviewCount !== 1 ? "s" : ""}
              </p>
            </div>
            <ul className="flex-1 space-y-1.5" aria-label="Rating breakdown">
              {distribution.map(({ stars, count }) => (
                <li key={stars} className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="w-10 flex-shrink-0">{stars} star</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="block h-full rounded-full bg-amber-400"
                      style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-6 flex-shrink-0 text-right">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
            {reviews.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default Reviews;
