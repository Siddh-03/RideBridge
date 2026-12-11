import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  Hourglass,
  Loader2,
  MessageCircle,
  RotateCcw,
  Star,
  WifiOff,
  X,
} from "lucide-react";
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
  pending: { className: "badge-amber", label: "Pending", icon: Hourglass },
  confirmed: { className: "badge-green", label: "Confirmed", icon: Check },
  completed: { className: "badge-teal", label: "Completed", icon: Check },
  cancelled: { className: "badge-red", label: "Closed", icon: X },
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
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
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
        icon={ClipboardList}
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
      tone: "text-amber-300",
      items: bookings.filter((b) => b.status === "pending"),
    },
    {
      id: "confirmed",
      title: "Confirmed",
      tone: "text-emerald-300",
      items: bookings.filter((b) => b.status === "confirmed" || b.status === "completed"),
    },
    {
      id: "cancelled",
      title: "Declined or cancelled",
      tone: "text-slate-300",
      items: bookings.filter((b) => b.status === "cancelled"),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="space-y-7">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`bookings-${group.id}`}>
          <h2
            id={`bookings-${group.id}`}
            className={`mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider ${group.tone}`}
          >
            {group.title}
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-200">
              {group.items.length}
            </span>
          </h2>
          <div className="space-y-3">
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
  const StatusIcon = status.icon;
  const ride = booking.ride;
  const ridePast = ride ? isRidePast(ride) : true;
  const rideLocked = ride && ["ongoing", "completed", "cancelled"].includes(ride.status);
  const isOpen = booking.status === "pending" || booking.status === "confirmed";
  const isVerified = otherUser?.aadharVerified || otherUser?.licenseVerified;

  return (
    <article className="glass-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <UserAvatar user={otherUser} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {otherUser?._id ? (
                <button
                  type="button"
                  onClick={() => onViewProfile(otherUser._id)}
                  className="truncate rounded font-semibold text-white underline-offset-2 hover:text-cyan-300 hover:underline"
                  aria-label={`View ${otherUser.name}'s profile`}
                >
                  {otherUser.name}
                </button>
              ) : (
                <p className="truncate font-semibold text-white">Deleted user</p>
              )}
              <span className="text-xs text-slate-400">{isDriver ? "wants a seat" : "is driving"}</span>
              {typeof otherUser?.rating === "number" && (
                <span className="flex items-center gap-1 text-xs text-slate-300">
                  <Star className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                  {otherUser.rating.toFixed(1)}
                </span>
              )}
              {isVerified && <VerifiedBadge className="px-2 py-0.5 text-[11px]" />}
            </div>

            {ride ? (
              <>
                <p className="mt-1 text-sm text-slate-200">
                  {ride.from} <span className="text-slate-400">→</span> {ride.to}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="badge">
                    <CalendarDays className="h-3 w-3" aria-hidden="true" />
                    {formatRideDate(ride.date)}
                  </span>
                  <span className="badge">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatRideTime(ride.time)}
                  </span>
                  <span className="badge badge-teal">{formatINR(ride.price)}</span>
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-400">This ride was removed by the driver.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <span className={`badge ${status.className}`}>
            <StatusIcon className="h-3 w-3" aria-hidden="true" />
            {status.label}
          </span>

          {booking.status === "pending" && isDriver && (
            <Button
              size="sm"
              variant="brand"
              className="h-10"
              onClick={() => onConfirm(booking._id)}
              disabled={busy || ridePast || rideLocked}
            >
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Confirm
            </Button>
          )}

          {booking.status === "confirmed" && ride && (
            <Button size="sm" variant="soft" className="h-10" onClick={() => onChat(booking)}>
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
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
              <X className="mr-2 h-4 w-4" aria-hidden="true" />
              {isDriver ? (booking.status === "pending" ? "Decline" : "Cancel seat") : "Cancel"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

export default BookingRequests;
