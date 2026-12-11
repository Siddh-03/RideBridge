import React, { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  Check,
  Clock,
  Flag,
  Loader2,
  MapPinOff,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  Route,
  Send,
  Share2,
  Siren,
  Star,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { RouteStops, SeatsBadge, VehicleBadge } from "@/components/rides/RideCard";
import { ReviewDialog } from "@/components/dashboard/RideList";
import SosDialog from "@/components/safety/SosDialog";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { useSocket } from "@/contexts/SocketContext";
import {
  canStartRide,
  formatINR,
  formatRideDate,
  formatRideTime,
  getRideDateTime,
  getRideStage,
} from "@/lib/rideUtils";

const stageBadges = {
  upcoming: { className: "badge-cyan", label: "Scheduled", icon: CalendarDays },
  ongoing: { className: "badge-green", label: "On the way", icon: Navigation },
  completed: { className: "badge-teal", label: "Completed", icon: Flag },
  cancelled: { className: "badge-red", label: "Cancelled", icon: Ban },
  expired: { className: "badge-amber", label: "Not started", icon: Clock },
};

const formatStamp = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

// The steps a trip goes through, with how far this one has got
const buildSteps = ({ ride, role, booking, stage }) => {
  const started = stage === "ongoing" || stage === "completed";
  const steps = [];

  if (role === "rider") {
    const confirmed = booking && ["confirmed", "completed"].includes(booking.status);
    steps.push({ label: "Seat requested", done: true, detail: formatStamp(booking?.createdAt) });
    steps.push({
      label: "Confirmed by driver",
      done: Boolean(confirmed),
      detail: confirmed ? "Your seat is reserved" : "Waiting for the driver's answer",
    });
  } else {
    steps.push({ label: "Ride posted", done: true, detail: formatStamp(ride.createdAt) });
  }

  steps.push({
    label: "On the way",
    done: started,
    current: stage === "ongoing",
    detail: started
      ? `Started ${formatStamp(ride.startedAt) || ""}`.trim()
      : `Leaves ${formatRideDate(ride.date)} at ${formatRideTime(ride.time)}`,
  });
  steps.push({
    label: "Arrived",
    done: stage === "completed",
    detail: stage === "completed" ? `Completed ${formatStamp(ride.completedAt) || ""}`.trim() : "Trip not finished yet",
  });
  return steps;
};

const TripPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { openChat } = useChat();
  const { socket } = useSocket();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // "cancel-ride" | "cancel-booking"
  const [sosOpen, setSosOpen] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [profileId, setProfileId] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/login?next=${encodeURIComponent(`/rides/${id}`)}`, { replace: true });
    }
  }, [authLoading, user, navigate, id]);

  const load = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      try {
        const res = await api.get(`/rides/${id}/trip`);
        setTrip(res.data);
        setNotFound(false);
      } catch (error) {
        if (error.response?.status === 404) setNotFound(true);
        else if (showSpinner) setNotFound(true);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    if (user) load(true);
  }, [user, load]);

  // Has this rider already reviewed the trip?
  useEffect(() => {
    if (!user || trip?.role !== "rider") return;
    api
      .get("/reviews/given")
      .then((res) => Array.isArray(res.data) && setReviewed(res.data.map(String).includes(String(id))))
      .catch(() => {});
  }, [user, trip?.role, id]);

  // Follow status changes and new bookings live
  useEffect(() => {
    if (!socket) return;
    const onRideStatus = (payload) => {
      if (String(payload.rideId) === String(id)) load();
    };
    const onNotification = (notification) => {
      if (String(notification.rideId) === String(id)) load();
    };
    socket.on("rideStatus", onRideStatus);
    socket.on("notification", onNotification);
    return () => {
      socket.off("rideStatus", onRideStatus);
      socket.off("notification", onNotification);
    };
  }, [socket, id, load]);

  if (authLoading || !user || loading) {
    return (
      <div className="container mx-auto max-w-4xl space-y-4 px-4 py-10" role="status">
        <span className="sr-only">Loading trip…</span>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (notFound || !trip) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={MapPinOff}
          title="We couldn't find this trip"
          description="The ride may have been removed by the driver, or the link is incorrect."
          action={
            <>
              <Button asChild variant="brand">
                <Link to="/dashboard">Go to dashboard</Link>
              </Button>
              <Button asChild variant="quiet">
                <Link to="/search">Find a ride</Link>
              </Button>
            </>
          }
        />
      </div>
    );
  }

  const { ride, role, booking, passengers } = trip;
  const driver = ride.driver;
  const stage = getRideStage(ride);
  const badge = stageBadges[stage];
  const BadgeIcon = badge.icon;
  const isDriver = role === "driver";
  const hasSeat = booking && ["confirmed", "completed"].includes(booking.status);
  const isParticipant = isDriver || (booking && booking.status !== "cancelled");
  const steps = buildSteps({ ride, role, booking, stage });
  const departure = getRideDateTime(ride);
  const startOpensAt = departure ? new Date(departure.getTime() - 60 * 60 * 1000) : null;

  const changeStatus = async (status) => {
    setBusy(status);
    try {
      await api.put(`/rides/${ride._id}/status`, { status });
      await load();
      toast({
        title:
          status === "ongoing"
            ? "Ride started"
            : status === "completed"
            ? "Ride completed"
            : "Ride cancelled",
        description:
          status === "ongoing"
            ? "Your passengers have been told you're on the way."
            : status === "completed"
            ? "Thanks for sharing the journey."
            : "Everyone who requested this ride has been notified.",
      });
      setConfirmAction(null);
    } catch (error) {
      toast({
        title: "Could not update the ride",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  };

  const cancelBooking = async () => {
    setBusy("cancel-booking");
    try {
      await api.put(`/bookings/${booking._id}/cancel`);
      await load();
      toast({ title: "Booking cancelled", description: "The driver has been notified." });
      setConfirmAction(null);
    } catch (error) {
      toast({
        title: "Could not cancel",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  };

  const requestSeat = async () => {
    setBusy("request");
    try {
      await api.post("/bookings", { rideId: ride._id });
      await load();
      toast({ title: "Request sent", description: "The driver has been notified." });
    } catch (error) {
      toast({
        title: "Request failed",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  };

  const shareTrip = async () => {
    const text = `RideBridge trip: ${ride.from} to ${ride.to} on ${formatRideDate(ride.date)} at ${formatRideTime(
      ride.time
    )}. Driver: ${driver.name}${ride.vehicleType ? ` (${ride.vehicleType})` : ""}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My RideBridge trip", text, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);
        toast({ title: "Trip details copied", description: "Paste them into any message." });
      }
    } catch (error) {
      // Sharing was dismissed
    }
  };

  return (
    <>
      <Helmet>
        <title>{`${ride.from.split(",")[0]} to ${ride.to.split(",")[0]} - RideBridge`}</title>
      </Helmet>

      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Link
          to="/dashboard"
          className="mb-5 inline-flex items-center gap-1.5 rounded-md text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>

        {/* Live banner while the ride is in progress */}
        {stage === "ongoing" && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3"
            role="status"
          >
            <span className="relative flex h-3 w-3 flex-shrink-0">
              <span className="pulse-soft absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            </span>
            <p className="text-sm text-emerald-100">
              <strong className="font-semibold">This ride is in progress.</strong>{" "}
              {isDriver ? "Mark it complete when everyone has arrived." : "Have a safe trip — SOS is one tap away below."}
            </p>
          </motion.div>
        )}

        {stage === "cancelled" && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100" role="status">
            This ride was cancelled by the driver{ride.cancelledAt ? ` on ${formatStamp(ride.cancelledAt)}` : ""}.
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            {/* Trip summary */}
            <section className="glass-card p-5 sm:p-6" aria-label="Trip summary">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-white sm:text-2xl">Trip details</h1>
                <span className={`badge ${badge.className}`}>
                  <BadgeIcon className="h-3 w-3" aria-hidden="true" />
                  {badge.label}
                </span>
              </div>

              <RouteStops from={ride.from} to={ride.to} time={ride.time} />

              <div className="mt-5 flex flex-wrap items-center gap-2">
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
                {ride.distanceKm > 0 && (
                  <span className="badge">
                    <Route className="h-3 w-3" aria-hidden="true" />≈ {ride.distanceKm} km
                  </span>
                )}
                {stage === "upcoming" && <SeatsBadge seats={ride.availableSeats} />}
              </div>
            </section>

            {/* Status timeline */}
            <section className="glass-card p-5 sm:p-6" aria-labelledby="trip-status-title">
              <h2 id="trip-status-title" className="mb-5 text-lg font-semibold text-white">
                Trip status
              </h2>
              <ol className="space-y-0">
                {steps.map((step, index) => (
                  <li key={step.label} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                          step.done
                            ? "border-cyan-400 bg-cyan-400 text-slate-950"
                            : "border-white/20 bg-transparent text-slate-400"
                        } ${step.current ? "ring-4 ring-cyan-400/25" : ""}`}
                      >
                        {step.done ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <span className="text-xs font-semibold">{index + 1}</span>
                        )}
                      </span>
                      {index < steps.length - 1 && (
                        <span
                          className={`my-1 w-0.5 flex-1 ${steps[index + 1].done ? "bg-cyan-400" : "bg-white/15"}`}
                          style={{ minHeight: "1.5rem" }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="pb-5">
                      <p className={`text-sm font-semibold ${step.done ? "text-white" : "text-slate-300"}`}>
                        {step.label}
                        {step.current && <span className="ml-2 text-xs font-medium text-cyan-300">Now</span>}
                        <span className="sr-only">{step.done ? " (done)" : " (not yet)"}</span>
                      </p>
                      {step.detail && <p className="mt-0.5 text-xs text-slate-400">{step.detail}</p>}
                    </div>
                  </li>
                ))}
              </ol>

              {/* Driver controls */}
              {isDriver && stage === "upcoming" && (
                <div className="mt-2 border-t border-white/10 pt-5">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="brand"
                      className="h-12 flex-1 text-base"
                      onClick={() => changeStatus("ongoing")}
                      disabled={!canStartRide(ride) || Boolean(busy)}
                    >
                      {busy === "ongoing" ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="mr-2 h-4 w-4" aria-hidden="true" />
                      )}
                      Start ride
                    </Button>
                    <Button
                      variant="danger"
                      className="h-12"
                      onClick={() => setConfirmAction("cancel-ride")}
                      disabled={Boolean(busy)}
                    >
                      <Ban className="mr-2 h-4 w-4" aria-hidden="true" />
                      Cancel ride
                    </Button>
                  </div>
                  {!canStartRide(ride) && startOpensAt && (
                    <p className="field-hint">
                      You can start the ride from {formatRideTime(
                        `${startOpensAt.getHours()}:${String(startOpensAt.getMinutes()).padStart(2, "0")}`
                      )}{" "}
                      on {formatRideDate(ride.date)}, one hour before departure.
                    </p>
                  )}
                </div>
              )}

              {isDriver && stage === "ongoing" && (
                <div className="mt-2 border-t border-white/10 pt-5">
                  <Button
                    variant="brand"
                    className="h-12 w-full text-base"
                    onClick={() => changeStatus("completed")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "completed" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Flag className="mr-2 h-4 w-4" aria-hidden="true" />
                    )}
                    Complete ride
                  </Button>
                </div>
              )}

              {/* Rider controls */}
              {role === "rider" && stage === "completed" && hasSeat && (
                <div className="mt-2 border-t border-white/10 pt-5">
                  {reviewed ? (
                    <p className="flex items-center gap-2 text-sm text-emerald-200">
                      <Star className="h-4 w-4 fill-current text-amber-400" aria-hidden="true" />
                      Thanks — you've reviewed this trip.
                    </p>
                  ) : (
                    <Button
                      className="h-12 w-full border border-amber-400/30 bg-amber-400/10 text-base text-amber-100 hover:bg-amber-400/20"
                      onClick={() => setReviewing(true)}
                    >
                      <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                      Rate {driver.name.split(" ")[0]}
                    </Button>
                  )}
                </div>
              )}

              {role === "rider" && stage === "upcoming" && booking?.status !== "cancelled" && (
                <div className="mt-2 border-t border-white/10 pt-5">
                  <Button
                    variant="danger"
                    className="h-11"
                    onClick={() => setConfirmAction("cancel-booking")}
                    disabled={Boolean(busy)}
                  >
                    {hasSeat ? "Cancel booking" : "Withdraw request"}
                  </Button>
                </div>
              )}

              {role === "rider" && booking?.status === "cancelled" && stage !== "cancelled" && (
                <p className="mt-2 border-t border-white/10 pt-5 text-sm text-slate-300">
                  Your request for this ride is closed.
                </p>
              )}

              {role === "visitor" && stage === "upcoming" && (
                <div className="mt-2 border-t border-white/10 pt-5">
                  <Button
                    variant="brand"
                    className="h-12 w-full text-base"
                    onClick={requestSeat}
                    disabled={Boolean(busy) || ride.availableSeats <= 0}
                  >
                    {busy === "request" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                    )}
                    {ride.availableSeats <= 0 ? "No seats left" : "Request seat"}
                  </Button>
                </div>
              )}
            </section>

            {/* Passengers (driver only) */}
            {isDriver && (
              <section className="glass-card p-5 sm:p-6" aria-labelledby="passengers-title">
                <h2 id="passengers-title" className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
                  <Users className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                  Passengers
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-slate-200">
                    {passengers.length}
                  </span>
                </h2>
                {passengers.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    Nobody has requested a seat yet. Riders who do will appear here.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {passengers.map((passenger) => (
                      <li
                        key={passenger.bookingId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => setProfileId(passenger.rider._id)}
                          className="flex min-w-0 items-center gap-3 rounded-lg text-left"
                        >
                          <UserAvatar user={passenger.rider} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-white">
                              {passenger.rider.name}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-slate-300">
                              <Star className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                              {typeof passenger.rider.rating === "number" ? passenger.rider.rating.toFixed(1) : "–"}
                              <span className="text-slate-400">· View profile</span>
                            </span>
                          </span>
                        </button>
                        <div className="flex items-center gap-2">
                          <span
                            className={`badge ${
                              passenger.status === "pending" ? "badge-amber" : "badge-green"
                            } capitalize`}
                          >
                            {passenger.status}
                          </span>
                          {passenger.status === "pending" && (
                            <Button asChild size="sm" variant="soft" className="h-10">
                              <Link to="/dashboard?tab=bookings">Review</Link>
                            </Button>
                          )}
                          {passenger.status !== "pending" && (
                            <>
                              <Button
                                size="sm"
                                variant="quiet"
                                className="h-10"
                                onClick={() =>
                                  openChat({ rideId: ride._id, recipient: passenger.rider })
                                }
                                aria-label={`Chat with ${passenger.rider.name}`}
                              >
                                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                              </Button>
                              {passenger.rider.mobile && (
                                <Button asChild size="sm" variant="quiet" className="h-10">
                                  <a href={`tel:+91${passenger.rider.mobile}`} aria-label={`Call ${passenger.rider.name}`}>
                                    <Phone className="h-4 w-4" aria-hidden="true" />
                                  </a>
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          {/* Side column */}
          <aside className="space-y-6">
            {!isDriver && (
              <section className="glass-card p-5" aria-labelledby="driver-title">
                <h2 id="driver-title" className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Your driver
                </h2>
                <button
                  type="button"
                  onClick={() => setProfileId(driver._id)}
                  className="flex w-full items-center gap-3.5 rounded-lg text-left"
                >
                  <UserAvatar user={driver} size="lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold text-white">{driver.name}</span>
                    <span className="flex items-center gap-1 text-sm text-slate-300">
                      <Star className="h-3.5 w-3.5 fill-current text-amber-400" aria-hidden="true" />
                      {typeof driver.rating === "number" ? driver.rating.toFixed(1) : "–"}
                      <span className="text-slate-400">· View profile</span>
                    </span>
                  </span>
                </button>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(driver.aadharVerified || driver.licenseVerified) && <VerifiedBadge />}
                  <VehicleBadge type={ride.vehicleType} />
                </div>
                {hasSeat && stage !== "cancelled" && (
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="soft"
                      className="h-11 flex-1"
                      onClick={() => openChat({ rideId: ride._id, recipient: driver })}
                    >
                      <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                      Chat
                    </Button>
                    {driver.mobile && (
                      <Button asChild variant="quiet" className="h-11 flex-1">
                        <a href={`tel:+91${driver.mobile}`}>
                          <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                          Call
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </section>
            )}

            {isParticipant && (
              <section className="glass-card space-y-3 p-5" aria-labelledby="trip-safety-title">
                <h2 id="trip-safety-title" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Safety
                </h2>
                <Button variant="quiet" className="h-11 w-full" onClick={shareTrip}>
                  <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Share trip details
                </Button>
                <Button
                  className="h-12 w-full border-0 bg-red-500 text-base font-bold text-white hover:bg-red-600"
                  onClick={() => setSosOpen(true)}
                >
                  <Siren className="mr-2 h-5 w-5" aria-hidden="true" />
                  SOS
                </Button>
                <p className="text-xs leading-relaxed text-slate-400">
                  SOS lets you call 112, reach your trusted contacts and alert the RideBridge safety team.
                </p>
              </section>
            )}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && !busy && setConfirmAction(null)}
        destructive
        loading={Boolean(busy)}
        onConfirm={() => (confirmAction === "cancel-ride" ? changeStatus("cancelled") : cancelBooking())}
        title={confirmAction === "cancel-ride" ? "Cancel this ride?" : "Cancel this booking?"}
        description={
          confirmAction === "cancel-ride"
            ? "Everyone who requested or booked a seat will be told the ride is off. This can't be undone."
            : "You will give up your seat and the driver will be notified. This can't be undone."
        }
        confirmLabel={confirmAction === "cancel-ride" ? "Cancel ride" : "Cancel booking"}
      />

      <SosDialog open={sosOpen} onOpenChange={setSosOpen} ride={ride} driverName={driver.name} />

      <PublicProfileDialog
        userId={profileId}
        open={Boolean(profileId)}
        onOpenChange={(open) => !open && setProfileId(null)}
      />

      {reviewing && (
        <ReviewDialog
          ride={ride}
          onClose={() => setReviewing(false)}
          onSubmitted={() => setReviewed(true)}
        />
      )}
    </>
  );
};

export default TripPage;
