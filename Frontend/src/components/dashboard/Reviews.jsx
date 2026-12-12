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
        className={`${size} ${i < Math.round(rating) ? "fill-current text-[#d99a00]" : "text-[#c3cbc6]"}`}
        aria-hidden="true"
      />
    ))}
  </div>
);

const ReviewCard = ({ review }) => (
  <li className="py-4">
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <UserAvatar user={review?.reviewer} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-ink">{review?.reviewer?.name || "RideBridge user"}</p>
          <p className="tnum text-[13px] text-soft">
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
    {review?.comment && <p className="text-[15px] leading-relaxed text-ink">{review.comment}</p>}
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
      <div className="space-y-4" role="status">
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
    <div>
      <h2 className="section-title border-b border-ink pb-2">Reviews and ratings</h2>

      {error ? (
        <p className="py-5 text-[15px] text-soft">
          We couldn't load your reviews right now. Please try again later.
        </p>
      ) : reviewCount === 0 ? (
        <div className="py-5">
          <p className="font-semibold text-ink">No reviews yet</p>
          <p className="mt-1 max-w-md text-[15px] leading-relaxed text-soft">
            After a shared trip, the people you travelled with can rate the ride. Their reviews appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-6 border-b border-line py-5 sm:flex-row sm:items-center">
            <div className="sm:w-40">
              <p className="tnum text-4xl font-bold leading-none text-ink">{averageRating.toFixed(1)}</p>
              <div className="mt-2">
                <StarRating rating={averageRating} />
              </div>
              <p className="tnum mt-1 text-sm text-soft">
                {reviewCount} review{reviewCount !== 1 ? "s" : ""}
              </p>
            </div>
            <ul className="max-w-md flex-1 space-y-1.5" aria-label="Rating breakdown">
              {distribution.map(({ stars, count }) => (
                <li key={stars} className="tnum flex items-center gap-3 text-[13px] text-soft">
                  <span className="w-10 flex-shrink-0">{stars} star</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-sm bg-surface">
                    <span
                      className="block h-full bg-ink"
                      style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-6 flex-shrink-0 text-right">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="rows">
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
