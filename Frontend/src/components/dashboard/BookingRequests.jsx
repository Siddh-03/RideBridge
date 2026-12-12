import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Star, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { ListSkeleton } from "@/components/ui/Skeleton";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { toast } from "@/components/ui/use-toast";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import { formatINR, formatRideDate, formatRideTime, isRidePast } from "@/lib/rideUtils";

const statusStyles = {
  pending: { className: "badge-amber", label: "Pending" },
  confirmed: { className: "badge-green", label: "Confirmed" },
  completed: { className: "", label: "Completed" },
  cancelled: { className: "badge-red", label: "Closed" },
};

const BookingRequests = ({ bookings = [], setBookings, loading, loadError, onRetry }) => {
  const { user } = useAuth();
  const { openChat } = useChat();
  const [actionLoading, setActionLoading] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [profileId, setProfileId] = useState(null);

  const isDriver = user?.userType === "driver";

  const updateStatus = (bookingId, status) =>
    setBookings((prev) => prev.map((b) => (b._id === bookingId ? { ...b, status } : b)));

  const handleConfirm = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      await api.put(`/bookings/${bookingId}/confirm`);
      updateStatus(bookingId, "confirmed");
      toast({
        title: "Booking confirmed",
        description: "The rider has been notified and can now chat with you.",
      });
    } catch (error) {
      toast({
        title: "Could not confirm",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!toCancel) return;
    const bookingId = toCancel._id;
    setActionLoading(bookingId);
    try {
      await api.put(`/bookings/${bookingId}/cancel`);
      updateStatus(bookingId, "cancelled");
      toast({
        title: isDriver ? "Request declined" : "Booking cancelled",
        description: isDriver ? "The rider has been notified." : "The driver has been notified.",
      });
      setToCancel(null);
    } catch (error) {
      toast({
        title: "Could not cancel",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleChat = (booking) => {
    const otherUser = isDriver ? booking.rider : booking.driver;
    openChat({
      rideId: booking.ride?._id,
      recipient: {
        _id: otherUser?._id,
        name: otherUser?.name,
        avatarVersion: otherUser?.avatarVersion,
      },
    });
  };

  if (loading) return <ListSkeleton rows={2} />;

  if (loadError) {
    return (
      <EmptyState
        tone="error"
        icon={WifiOff}
        title="We couldn't load your bookings"
        description="Check your connection and try again."
        action={
          onRetry && (
            <Button variant="brand" onClick={onRetry}>
              Try again
            </Button>
          )
        }
      />
    );
  }

  if (bookings.length === 0) {
    return (
      <EmptyState
        title={isDriver ? "No booking requests yet" : "You haven't requested a ride yet"}
        description={
          isDriver
            ? "When riders ask for a seat on your rides, you can confirm or decline them here."
            : "Find a ride on your route and request a seat. You'll see the driver's answer here."
        }
        action={
          !isDriver && (
            <Button asChild variant="brand">
              <Link to="/search">Find a ride</Link>
            </Button>
          )
        }
      />
    );
  }

  const groups = [
    {
      id: "pending",
      title: isDriver ? "Waiting for your reply" : "Waiting for the driver",
      items: bookings.filter((b) => b.status === "pending"),
    },
    {
      id: "confirmed",
      title: "Confirmed",
      items: bookings.filter((b) => b.status === "confirmed" || b.status === "completed"),
    },
    {
      id: "cancelled",
      title: "Declined or cancelled",
      items: bookings.filter((b) => b.status === "cancelled"),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`bookings-${group.id}`}>
          <h2 id={`bookings-${group.id}`} className="section-title border-b border-ink pb-2">
            {group.title} <span className="tnum font-normal text-soft">({group.items.length})</span>
          </h2>
          <div className="rows">
            {group.items.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                isDriver={isDriver}
                onConfirm={handleConfirm}
                onCancel={setToCancel}
                onChat={handleChat}
                onViewProfile={setProfileId}
                busy={actionLoading === booking._id}
              />
            ))}
          </div>
        </section>
      ))}

      <ConfirmDialog
        open={Boolean(toCancel)}
        onOpenChange={(open) => !open && !actionLoading && setToCancel(null)}
        destructive
        loading={Boolean(actionLoading)}
        onConfirm={handleCancel}
        title={
          isDriver
            ? toCancel?.status === "confirmed"
              ? "Cancel this rider's seat?"
              : "Decline this request?"
            : "Cancel this booking?"
        }
        description={
          toCancel
            ? isDriver
              ? `${toCancel.rider?.name || "The rider"} will be told they no longer have a seat on this ride.`
              : "You will give up your seat and the driver will be notified. This can't be undone."
            : ""
        }
        confirmLabel={isDriver && toCancel?.status !== "confirmed" ? "Decline request" : "Cancel booking"}
      />

      <PublicProfileDialog
        userId={profileId}
        open={Boolean(profileId)}
        onOpenChange={(open) => !open && setProfileId(null)}
      />
    </div>
  );
};

const BookingCard = ({ booking, isDriver, onConfirm, onCancel, onChat, onViewProfile, busy }) => {
  const otherUser = isDriver ? booking.rider : booking.driver;
  const status = statusStyles[booking.status] || statusStyles.pending;
  const ride = booking.ride;
  const ridePast = ride ? isRidePast(ride) : true;
  const rideLocked = ride && ["ongoing", "completed", "cancelled"].includes(ride.status);
  const isOpen = booking.status === "pending" || booking.status === "confirmed";
  const isVerified = otherUser?.aadharVerified || otherUser?.licenseVerified;

  return (
    <article className="py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <UserAvatar user={otherUser} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {otherUser?._id ? (
                <button
                  type="button"
                  onClick={() => onViewProfile(otherUser._id)}
                  className="truncate rounded-sm font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
                  aria-label={`View ${otherUser.name}'s profile`}
                >
                  {otherUser.name}
                </button>
              ) : (
                <p className="truncate font-semibold text-ink">Deleted user</p>
              )}
              <span className="text-sm text-soft">
                {isDriver ? (booking.status === "pending" ? "wants a seat" : "rider") : "is driving"}
              </span>
              {typeof otherUser?.rating === "number" && (
                <span className="tnum flex items-center gap-1 text-[13px] text-soft">
                  <Star className="h-3.5 w-3.5 fill-current text-[#d99a00]" aria-hidden="true" />
                  {otherUser.rating.toFixed(1)}
                </span>
              )}
              {isVerified && <VerifiedBadge />}
            </div>

            {ride ? (
              <>
                <p className="mt-0.5 text-[15px] text-ink">
                  {ride.from} to {ride.to}
                </p>
                <p className="tnum mt-0.5 text-sm text-soft">
                  {formatRideDate(ride.date)}, {formatRideTime(ride.time)} · {formatINR(ride.price)} per seat
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-soft">This ride was removed by the driver.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-lg:pl-[52px] lg:justify-end">
          <span className={`badge ${status.className}`}>{status.label}</span>

          {booking.status === "pending" && isDriver && (
            <Button
              size="sm"
              variant="brand"
              className="h-10"
              onClick={() => onConfirm(booking._id)}
              disabled={busy || ridePast || rideLocked}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Confirm
            </Button>
          )}

          {booking.status === "confirmed" && ride && (
            <Button size="sm" variant="soft" className="h-10" onClick={() => onChat(booking)}>
              Chat
            </Button>
          )}

          {ride && booking.status !== "cancelled" && (
            <Button asChild size="sm" variant="quiet" className="h-10">
              <Link to={`/rides/${ride._id}`}>View trip</Link>
            </Button>
          )}

          {isOpen && !rideLocked && (!ridePast || booking.status === "pending") && (
            <Button size="sm" variant="danger" className="h-10" onClick={() => onCancel(booking)} disabled={busy}>
              {isDriver ? (booking.status === "pending" ? "Decline" : "Cancel seat") : "Cancel"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

export default BookingRequests;
