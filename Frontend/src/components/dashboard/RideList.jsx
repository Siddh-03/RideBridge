import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Star } from "lucide-react";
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
import { RouteStops, SeatsBadge, vehicleLabel } from "@/components/rides/RideCard";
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rate your ride</DialogTitle>
          <DialogDescription>
            {ride.from} to {ride.to}, {formatRideDate(ride.date)}, with {revieweeName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset>
            <legend className="field-label">How was the ride?</legend>
            <div className="-ml-1.5 flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} star${star !== 1 ? "s" : ""}`}
                  aria-pressed={rating === star}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  onClick={() => setRating(star)}
                  className="rounded-md p-1.5"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= (hoveredRating || rating) ? "fill-current text-[#d99a00]" : "text-[#c3cbc6]"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <p className="mt-1 h-5 text-sm text-soft" aria-live="polite">
              {ratingWords[hoveredRating || rating]}
            </p>
          </fieldset>

          <div>
            <label htmlFor="review-comment" className="field-label">
              Comment <span className="text-soft">(optional)</span>
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Was the driver on time? Did you feel safe?"
              rows={3}
              maxLength={500}
              className="input-field resize-none"
            />
            <p className="field-hint tnum text-right">{comment.length}/500</p>
          </div>

          <Button type="submit" variant="brand" disabled={rating === 0 || submitting} className="w-full">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Submitting…" : "Submit review"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// ========== RIDE ROW ==========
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

  // One status label per row, the most useful one first
  let status = null;
  if (stage === "ongoing") status = <span className="badge badge-green">On the way</span>;
  else if (stage === "cancelled") status = <span className="badge badge-red">Ride cancelled</span>;
  else if (isDriver && stage === "completed") status = <span className="badge">Completed</span>;
  else if (isDriver && !isPast && counts?.pending > 0)
    status = <span className="badge badge-amber">{counts.pending} waiting</span>;
  else if (!isDriver)
    status = isConfirmed ? (
      <span className="badge badge-green">{isPast ? "Travelled" : "Seat confirmed"}</span>
    ) : (
      <span className="badge badge-amber">{isPast ? "Never confirmed" : "Waiting for driver"}</span>
    );

  const details = [
    `${formatINR(ride.price)} per seat`,
    vehicleLabel(ride.vehicleType),
    isDriver && counts?.confirmed > 0 ? `${counts.confirmed} confirmed` : "",
  ].filter(Boolean);

  const linkButton = "text-link text-sm";

  return (
    <article
      className="grid grid-cols-1 gap-x-5 gap-y-3 py-5 md:grid-cols-[7.5rem_minmax(0,1fr)_auto] md:items-start"
      aria-label={`Ride from ${ride.from} to ${ride.to}`}
    >
      <div>
        <p className="tnum text-xl font-bold leading-tight text-ink">{formatRideTime(ride.time)}</p>
        <p className="tnum text-sm text-soft">
          {formatRideDate(ride.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
        </p>
      </div>

      <div className="min-w-0">
        <RouteStops from={ride.from} to={ride.to} />
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-[21px]">
          <span className="tnum text-sm text-soft">{details.join(" · ")}</span>
          {status}
          {isDriver && isEditable && <SeatsBadge seats={ride.availableSeats} />}
        </div>

        {!isDriver && driverName && (
          <div className="mt-2.5 flex items-center gap-2 pl-[21px]">
            <UserAvatar user={ride.driver} name={driverName} size="xs" />
            <span className="text-sm font-medium text-ink">{driverName}</span>
            {typeof driverRating === "number" && (
              <span className="tnum flex items-center gap-1 text-[13px] text-soft">
                <Star className="h-3.5 w-3.5 fill-current text-[#d99a00]" aria-hidden="true" />
                {driverRating.toFixed(1)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:max-w-[17rem] md:justify-end">
        {isDriver && canStartRide(ride) && (
          <Button asChild size="sm" variant="brand" className="h-10">
            <Link to={`/rides/${ride._id}`}>Start ride</Link>
          </Button>
        )}
        <Button asChild size="sm" variant={stage === "ongoing" ? "brand" : "quiet"} className="h-10">
          <Link to={`/rides/${ride._id}`}>{stage === "ongoing" ? "Track trip" : "View trip"}</Link>
        </Button>

        {isDriver && isEditable && (
          <>
            <button type="button" className={linkButton} onClick={() => onEdit(ride)}>
              Edit
            </button>
            <button
              type="button"
              className="text-sm font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
              onClick={() => onDelete(ride)}
            >
              Delete
            </button>
          </>
        )}

        {!isDriver && isEditable && (
          <>
            {isConfirmed && (
              <button type="button" className={linkButton} onClick={() => onChat(ride)}>
                Chat
              </button>
            )}
            <button
              type="button"
              className="text-sm font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
              onClick={() => onCancelBooking(ride)}
            >
              {isConfirmed ? "Cancel booking" : "Withdraw request"}
            </button>
          </>
        )}

        {!isDriver &&
          isPast &&
          stage !== "cancelled" &&
          isConfirmed &&
          (reviewed ? (
            <span className="text-sm text-soft">Reviewed</span>
          ) : (
            <Button size="sm" variant="soft" className="h-10" onClick={() => onRate(ride)}>
              Rate driver
            </Button>
          ))}
      </div>
    </article>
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
          title="No past rides yet"
          description="Rides you have completed will be listed here."
        />
      );
    }
    return isDriver ? (
      <EmptyState
        title="You have no upcoming rides"
        description="Post the next trip you are making and riders on that route can request a seat."
        action={
          <Button variant="brand" onClick={onPostRide}>
            Post a ride
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No upcoming rides"
        description="Search your route and request a seat. Your requests and bookings show up here."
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
      <div className="rows border-y border-line">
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
