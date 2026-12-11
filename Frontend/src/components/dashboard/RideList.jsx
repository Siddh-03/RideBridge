import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  CalendarDays,
  Car,
  Check,
  Clock,
  Hourglass,
  Loader2,
  MessageCircle,
  Navigation,
  Pencil,
  Play,
  Search,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import EmptyState from "@/components/ui/EmptyState";
import UserAvatar from "@/components/ui/UserAvatar";
import { RouteStops, SeatsBadge, VehicleBadge } from "@/components/rides/RideCard";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import {
  canStartRide,
  formatINR,
  formatRideDate,
  formatRideTime,
  getRideStage,
  isRidePast,
} from "@/lib/rideUtils";

const ratingWords = ["", "Poor", "Below average", "Average", "Good", "Excellent"];

// ========== REVIEW DIALOG ==========
export const ReviewDialog = ({ ride, onClose, onSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const revieweeId = ride.driver?._id || ride.driverId;
  const revieweeName = ride.driver?.name || ride.driverName || "your driver";

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      toast({
        title: "Review submitted",
        description: `You rated ${revieweeName} ${rating} star${rating !== 1 ? "s" : ""}.`,
      });
      onSubmitted(ride._id);
      onClose();
    } catch (error) {
      const message = error.response?.data?.message || "Could not submit review.";
      // The server remembers earlier reviews even if this device does not
      if (/already reviewed/i.test(message)) {
        onSubmitted(ride._id);
        onClose();
      }
      toast({ title: "Review not saved", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-white/10 bg-[#0f1729] text-white">
        <DialogHeader>
          <DialogTitle className="text-left text-lg text-white">Rate your ride</DialogTitle>
          <DialogDescription className="text-left text-sm text-slate-400">
            {ride.from} → {ride.to} · {formatRideDate(ride.date)} with {revieweeName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset className="text-center">
            <legend className="mx-auto mb-3 text-sm text-slate-300">How was your experience?</legend>
            <div className="flex items-center justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} star${star !== 1 ? "s" : ""}`}
                  aria-pressed={rating === star}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  onClick={() => setRating(star)}
                  className="rounded-lg p-1.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-9 w-9 transition-colors ${
                      star <= (hoveredRating || rating) ? "fill-current text-amber-400" : "text-slate-600"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <p className="mt-2 h-4 text-xs text-slate-300" aria-live="polite">
              {ratingWords[hoveredRating || rating]}
            </p>
          </fieldset>

          <div>
            <label htmlFor="review-comment" className="field-label">
              Comment <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Punctual? Safe driving? Share what stood out."
              rows={3}
              maxLength={500}
              className="input-field resize-none"
            />
            <p className="field-hint text-right">{comment.length}/500</p>
          </div>

          <Button type="submit" variant="brand" disabled={rating === 0 || submitting} className="h-11 w-full">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Submitting…" : "Submit review"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// ========== RIDE CARD ==========
const DashboardRideCard = ({
  ride,
  userType,
  counts,
  onDelete,
  onEdit,
  onCancelBooking,
  onChat,
  onRate,
  reviewed,
}) => {
  const isPast = isRidePast(ride);
  const stage = getRideStage(ride);
  const isEditable = stage === "upcoming" && !isPast;
  const isDriver = userType === "driver";
  const isConfirmed = ride.bookingStatus === "confirmed" || ride.bookingStatus === "completed";
  const driverName = ride.driver?.name || ride.driverName;
  const driverRating = ride.driver?.rating ?? ride.driverRating;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
      aria-label={`Ride from ${ride.from} to ${ride.to}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <RouteStops from={ride.from} to={ride.to} time={ride.time} />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="badge">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              {formatRideDate(ride.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </span>
            <span className="badge">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatRideTime(ride.time)}
            </span>
            <span className="badge badge-teal">{formatINR(ride.price)} per seat</span>
            <VehicleBadge type={ride.vehicleType} />

            {stage === "ongoing" && (
              <span className="badge badge-green">
                <Navigation className="h-3 w-3" aria-hidden="true" />
                On the way
              </span>
            )}
            {stage === "cancelled" && (
              <span className="badge badge-red">
                <Ban className="h-3 w-3" aria-hidden="true" />
                Ride cancelled
              </span>
            )}

            {isDriver && isEditable && <SeatsBadge seats={ride.availableSeats} />}
            {isDriver && counts?.confirmed > 0 && (
              <span className="badge badge-green">
                <Users className="h-3 w-3" aria-hidden="true" />
                {counts.confirmed} confirmed
              </span>
            )}
            {isDriver && !isPast && counts?.pending > 0 && (
              <span className="badge badge-amber">
                <Hourglass className="h-3 w-3" aria-hidden="true" />
                {counts.pending} waiting
              </span>
            )}

            {!isDriver &&
              stage !== "cancelled" &&
              (isConfirmed ? (
                <span className="badge badge-green">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {isPast ? "Travelled" : "Seat confirmed"}
                </span>
              ) : (
                <span className="badge badge-amber">
                  <Hourglass className="h-3 w-3" aria-hidden="true" />
                  {isPast ? "Never confirmed" : "Waiting for driver"}
                </span>
              ))}
          </div>

          {!isDriver && driverName && (
            <div className="mt-4 flex items-center gap-2.5">
              <UserAvatar user={ride.driver} name={driverName} size="sm" />
              <span className="text-sm text-slate-200">{driverName}</span>
              {typeof driverRating === "number" && (
                <span className="flex items-center gap-1 text-xs text-slate-300">
                  <Star className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                  {driverRating.toFixed(1)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-stretch">
          {isDriver && canStartRide(ride) && (
            <Button asChild size="sm" variant="brand" className="h-10">
              <Link to={`/rides/${ride._id}`}>
                <Play className="mr-2 h-4 w-4" aria-hidden="true" />
                Start ride
              </Link>
            </Button>
          )}
          <Button asChild size="sm" variant={stage === "ongoing" ? "brand" : "soft"} className="h-10">
            <Link to={`/rides/${ride._id}`}>
              {stage === "ongoing" ? "Track trip" : "View trip"}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>

          {isDriver && isEditable && (
            <>
              <Button size="sm" variant="quiet" className="h-10" onClick={() => onEdit(ride)}>
                <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
                Edit
              </Button>
              <Button size="sm" variant="danger" className="h-10" onClick={() => onDelete(ride)}>
                <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            </>
          )}

          {isDriver && stage === "completed" && <span className="badge badge-teal">Completed</span>}

          {!isDriver && isEditable && (
            <>
              {isConfirmed && (
                <Button size="sm" variant="soft" className="h-10" onClick={() => onChat(ride)}>
                  <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                  Chat
                </Button>
              )}
              <Button size="sm" variant="danger" className="h-10" onClick={() => onCancelBooking(ride)}>
                {isConfirmed ? "Cancel booking" : "Withdraw request"}
              </Button>
            </>
          )}

          {!isDriver &&
            isPast &&
            stage !== "cancelled" &&
            isConfirmed &&
            (reviewed ? (
              <span className="badge badge-teal">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Reviewed
              </span>
            ) : (
              <Button
                size="sm"
                className="h-10 border border-amber-400/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20"
                onClick={() => onRate(ride)}
              >
                <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                Rate driver
              </Button>
            ))}
        </div>
      </div>
    </motion.article>
  );
};

// ========== RIDE LIST ==========
const RideList = ({
  rides,
  type,
  userType,
  bookingCounts = {},
  onDelete,
  onEdit,
  onCancelBooking,
  onChat,
  onPostRide,
}) => {
  const { user } = useAuth();
  const [reviewingRide, setReviewingRide] = useState(null);
  const [reviewedRides, setReviewedRides] = useState([]);
  const isDriver = userType === "driver";

  // Ask the server which rides were already reviewed so "Rate" is not offered twice
  useEffect(() => {
    if (!user || isDriver) return;
    let cancelled = false;
    api
      .get("/reviews/given")
      .then((res) => {
        if (!cancelled && Array.isArray(res.data)) setReviewedRides(res.data.map(String));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, isDriver]);

  if (!rides || rides.length === 0) {
    if (type === "past") {
      return (
        <EmptyState
          icon={Clock}
          title="No past rides yet"
          description="Rides you have completed will be listed here."
        />
      );
    }
    return isDriver ? (
      <EmptyState
        icon={Car}
        title="You have no upcoming rides"
        description="Post the next trip you're making and let riders request a seat."
        action={
          <Button variant="brand" onClick={onPostRide}>
            Post a ride
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={Search}
        title="No upcoming rides"
        description="Search your route and request a seat — your requests and bookings show up here."
        action={
          <Button asChild variant="brand">
            <Link to="/search">Find a ride</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-3">
        {rides.map((ride) => (
          <DashboardRideCard
            key={ride.bookingId || ride._id}
            ride={ride}
            userType={userType}
            counts={bookingCounts[ride._id]}
            onDelete={onDelete}
            onEdit={onEdit}
            onCancelBooking={onCancelBooking}
            onChat={onChat}
            onRate={setReviewingRide}
            reviewed={reviewedRides.includes(String(ride._id))}
          />
        ))}
      </div>

      {reviewingRide && (
        <ReviewDialog
          ride={reviewingRide}
          onClose={() => setReviewingRide(null)}
          onSubmitted={(rideId) => setReviewedRides((prev) => [...prev, String(rideId)])}
        />
      )}
    </>
  );
};

export default RideList;
