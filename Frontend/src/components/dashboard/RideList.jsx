import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Car,
  Users,
  DollarSign,
  Calendar,
  Clock,
  MapPin,
  Edit,
  Trash2,
  Star,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { isRidePast } from "@/lib/rideUtils";

// ========== REVIEW MODAL ==========
const ReviewModal = ({ ride, onClose, onSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const revieweeId = ride.driver?._id || ride.driverId;
  const revieweeName = ride.driver?.name || ride.driverName || "Driver";

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: "Please select a rating", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/reviews", {
        revieweeId,
        rideId: ride._id,
        rating,
        comment: comment.trim() || undefined,
      });
      toast({ title: "Review Submitted!", description: `You rated ${revieweeName} ${rating} star${rating !== 1 ? "s" : ""}.` });
      onSubmitted(ride._id);
      onClose();
    } catch (error) {
      toast({
        title: "Review Failed",
        description: error.response?.data?.message || "Could not submit review.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass-card p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-white">Rate Your Ride</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ride info */}
        <div className="bg-white/[0.03] rounded-xl p-3 mb-5">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
            <span className="text-slate-300 truncate">{ride.from}</span>
            <span className="text-slate-500">→</span>
            <span className="text-slate-300 truncate">{ride.to}</span>
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
            <Calendar className="w-3 h-3" />
            <span>{new Date(ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
            <span>•</span>
            <span>Driver: {revieweeName}</span>
          </div>
        </div>

        {/* Star Rating */}
        <div className="text-center mb-5">
          <p className="text-sm text-slate-400 mb-3">How was your experience?</p>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                onClick={() => setRating(star)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= (hoveredRating || rating)
                      ? "text-amber-400 fill-current"
                      : "text-slate-600"
                  }`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-xs text-slate-400 mt-2">
              {rating === 1 ? "Poor" : rating === 2 ? "Below Average" : rating === 3 ? "Average" : rating === 4 ? "Good" : "Excellent"}
            </p>
          )}
        </div>

        {/* Comment */}
        <div className="mb-5">
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">
            Comment (optional)
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            rows={3}
            maxLength={500}
            className="input-field resize-none"
          />
        </div>

        {/* Submit */}
        <Button
          onClick={handleSubmit}
          disabled={rating === 0 || submitting}
          className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11"
        >
          {submitting ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</>
          ) : (
            <>Submit Review</>
          )}
        </Button>
      </motion.div>
    </motion.div>
  );
};

// ========== RIDE CARD ==========
const RideCard = ({ ride, userType, onDelete, onEdit, onCancelBooking, onRate, reviewed }) => {
  const isPast = isRidePast(ride);
  const driverName = ride.driver?.name || ride.driverName;
  const driverRating = ride.driver?.rating ?? ride.driverRating;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-5 ${isPast ? "opacity-60" : ""}`}
    >
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Route */}
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="route-dot flex-shrink-0" />
              <span className="text-white font-medium truncate">{ride.from}</span>
              <span className="text-slate-500">→</span>
              <div className="route-dot destination flex-shrink-0" />
              <span className="text-white font-medium truncate">{ride.to}</span>
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>{new Date(ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              <span>{ride.time}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <DollarSign className="w-3.5 h-3.5 text-teal-400" />
              <span className="text-white font-medium">₹{ride.price}</span>
            </div>

            {userType === "driver" ? (
              <div className="flex items-center gap-1.5 text-slate-400">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {ride.availableSeats} {ride.availableSeats === 1 ? "seat" : "seats"} left
                </span>
              </div>
            ) : (
              <span className="badge badge-teal capitalize text-xs">
                {ride.vehicleType}
              </span>
            )}
          </div>

          {/* Driver Info (for riders) */}
          {userType === "rider" && driverName && (
            <div className="flex items-center gap-2 mt-2">
              <div className="w-6 h-6 bg-cyan-400/10 rounded-full text-xs flex items-center justify-center text-cyan-400 font-semibold">
                {driverName.charAt(0)}
              </div>
              <span className="text-sm text-slate-300">{driverName}</span>
              {ride.bookingStatus === "pending" && (
                <span className="badge badge-amber text-xs">Awaiting driver</span>
              )}
              {driverRating && (
                <div className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 text-amber-400 fill-current" />
                  <span className="text-xs text-slate-400">{Number(driverRating).toFixed(1)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 self-start">
          {userType === "driver" && !isPast && (
            <>
              <Button
                size="sm"
                variant="ghost"
                className="text-slate-400 hover:text-cyan-400 hover:bg-cyan-400/10 h-8 w-8 p-0"
                onClick={() => onEdit(ride)}
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-slate-400 hover:text-red-400 hover:bg-red-400/10 h-8 w-8 p-0"
                onClick={() => onDelete(ride._id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
          )}

          {userType === "rider" && !isPast && (
            <Button
              size="sm"
              className="bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs"
              onClick={() => onCancelBooking(ride._id)}
            >
              Cancel
            </Button>
          )}

          {isPast && (
            userType === "rider" ? (
              ride.bookingStatus === "pending" ? (
                <span className="badge text-xs">Not confirmed</span>
              ) : reviewed ? (
                <span className="badge badge-teal text-xs flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" /> Reviewed
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-amber-400 hover:bg-amber-400/10 text-xs"
                  onClick={() => onRate(ride)}
                >
                  <Star className="w-3.5 h-3.5 mr-1" />
                  Rate
                </Button>
              )
            ) : (
              <span className="badge badge-teal text-xs">Completed</span>
            )
          )}
        </div>
      </div>
    </motion.div>
  );
};

// ========== RIDE LIST ==========
const RideList = ({ rides, type, userType, onDelete, onEdit, onCancelBooking }) => {
  const { user } = useAuth();
  const [reviewingRide, setReviewingRide] = useState(null);
  const [reviewedRides, setReviewedRides] = useState([]);

  if (!user) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-slate-400">Loading your rides...</p>
      </div>
    );
  }

  if (!rides || rides.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <Car className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-white mb-1">No {type} rides</h3>
        <p className="text-sm text-slate-400">
          {userType === "driver"
            ? "Post a ride to get started!"
            : "This section is empty."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {rides.map((ride) => (
          <RideCard
            key={ride._id}
            ride={ride}
            userType={userType}
            onDelete={onDelete}
            onEdit={onEdit}
            onCancelBooking={onCancelBooking}
            onRate={(ride) => setReviewingRide(ride)}
            reviewed={reviewedRides.includes(ride._id)}
          />
        ))}
      </div>

      {/* Review Modal */}
      <AnimatePresence>
        {reviewingRide && (
          <ReviewModal
            ride={reviewingRide}
            onClose={() => setReviewingRide(null)}
            onSubmitted={(rideId) => setReviewedRides(prev => [...prev, rideId])}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default RideList;
