import React, { useEffect, useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";

const StarRating = ({ rating = 0 }) => (
  <div className="flex items-center gap-0.5">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < Math.round(rating) ? "text-amber-400 fill-current" : "text-slate-600"
        }`}
      />
    ))}
  </div>
);

const ReviewCard = ({ review }) => (
  <div className="p-4 bg-white/[0.03] border border-white/5 rounded-xl">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 bg-cyan-400/10 border border-cyan-400/20 rounded-full text-xs flex items-center justify-center text-cyan-400 font-semibold">
          {review?.reviewer?.name?.charAt(0) || "U"}
        </div>
        <span className="text-white text-sm font-medium">
          {review?.reviewer?.name || "User"}
        </span>
      </div>
      <StarRating rating={review?.rating || 0} />
    </div>
    {review?.comment && (
      <p className="text-sm text-slate-400 leading-relaxed">{review.comment}</p>
    )}
    <p className="text-[10px] text-slate-600 mt-2 text-right">
      {review?.createdAt
        ? new Date(review.createdAt).toLocaleDateString()
        : ""}
    </p>
  </div>
);

const Reviews = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/reviews/${user._id}`);
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating || 0);
        setReviewCount(res.data.reviewCount || 0);
      } catch (error) {
        console.error("Failed to fetch reviews", error);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [user]);

  if (loading) {
    return (
      <div className="glass-card p-16 flex justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-2">Reviews & Ratings</h2>
      <div className="flex items-center gap-2 mb-6">
        <StarRating rating={averageRating} />
        <span className="text-sm text-slate-400">
          {averageRating > 0
            ? `${averageRating.toFixed(1)} average from ${reviewCount} review${reviewCount !== 1 ? "s" : ""}`
            : "No reviews yet"}
        </span>
      </div>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <ReviewCard key={review._id} review={review} />
          ))
        ) : (
          <div className="text-center py-8">
            <Star className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400">
              No reviews yet. Reviews will appear here after completed rides.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reviews;
