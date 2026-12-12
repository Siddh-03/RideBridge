import React, { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Phone, Share2, Siren, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { RouteStops, SeatsBadge, VehicleBadge, vehicleLabel } from "@/components/rides/RideCard";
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
  upcoming: { className: "", label: "Scheduled" },
  ongoing: { className: "badge-green", label: "On the way" },
  completed: { className: "badge-green", label: "Completed" },
  cancelled: { className: "badge-red", label: "Cancelled" },
  expired: { className: "badge-amber", label: "Not started" },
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
      <div className="container mx-auto space-y-4 py-10" role="status">
        <span className="sr-only">Loading trip…</span>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full max-w-2xl" />
        <Skeleton className="h-40 w-full max-w-2xl" />
      </div>
    );
  }

  if (notFound || !trip) {
    return (
      <div className="container mx-auto max-w-2xl py-16">
        <EmptyState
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

      <div className="container mx-auto py-6 md:py-8">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>

        {/* Live banner while the ride is in progress */}
        {stage === "ongoing" && (
          <div className="mt-4 rounded-lg bg-brand px-4 py-3 text-[15px] text-white" role="status">
            <strong className="font-bold">This ride is in progress.</strong>{" "}
            {isDriver ? "Mark it complete when everyone has arrived." : "Have a safe trip. The SOS button is on this page if you need it."}
          </div>
        )}

        {stage === "cancelled" && (
          <div className="mt-4 rounded-lg border border-danger/40 bg-danger-tint px-4 py-3 text-[15px] font-medium text-danger-hover" role="status">
            This ride was cancelled by the driver{ride.cancelledAt ? ` on ${formatStamp(ride.cancelledAt)}` : ""}.
          </div>
        )}

        {/* Trip summary */}
        <section className="mt-5" aria-label="Trip summary">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="page-title">Trip details</h1>
            <span className={`badge ${badge.className}`}>{badge.label}</span>
          </div>
          <p className="tnum mt-1 text-[17px] text-ink">
            {formatRideDate(ride.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })},{" "}
            <span className="font-bold">{formatRideTime(ride.time)}</span>
          </p>

          <div className="mt-4 max-w-2xl">
            <RouteStops from={ride.from} to={ride.to} />
          </div>

          <dl className="mt-5 grid grid-cols-2 border-y border-line sm:grid-cols-4">
            <div className="py-3 pr-3">
              <dt className="text-sm text-soft">Price per seat</dt>
              <dd className="mt-0.5">
                <span className="tnum rounded-sm bg-sun px-1.5 text-lg font-bold text-ink">{formatINR(ride.price)}</span>
              </dd>
            </div>
            <div className="border-l border-line px-3 py-3">
              <dt className="text-sm text-soft">Vehicle</dt>
              <dd className="mt-0.5 text-lg font-bold text-ink">{vehicleLabel(ride.vehicleType) || "Not given"}</dd>
            </div>
            <div className="py-3 pr-3 max-sm:border-t max-sm:border-line sm:border-l sm:border-line sm:px-3">
              <dt className="text-sm text-soft">Distance</dt>
              <dd className="tnum mt-0.5 text-lg font-bold text-ink">
                {ride.distanceKm > 0 ? `about ${ride.distanceKm} km` : "Not given"}
              </dd>
            </div>
            <div className="border-l border-line px-3 py-3 max-sm:border-t">
              <dt className="text-sm text-soft">Seats left</dt>
              <dd className="mt-0.5 flex min-h-[1.75rem] items-center">
                {stage === "upcoming" ? (
                  ride.availableSeats > 2 ? (
                    <span className="tnum text-lg font-bold text-ink">{ride.availableSeats}</span>
                  ) : (
                    <SeatsBadge seats={ride.availableSeats} />
                  )
                ) : (
                  <span className="text-lg font-bold text-soft">Closed</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-10">
            {/* Status timeline */}
            <section aria-labelledby="trip-status-title">
              <h2 id="trip-status-title" className="section-title border-b border-ink pb-2">
                Trip status
              </h2>
              <ol className="mt-4">
                {steps.map((step, index) => (
                  <li key={step.label} className="flex gap-3.5">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                          step.done ? "border-brand bg-brand text-white" : "border-[#c3cbc6] bg-white text-soft"
                        }`}
                      >
                        {step.done ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <span className="tnum text-[11px] font-bold">{index + 1}</span>
                        )}
                      </span>
                      {index < steps.length - 1 && (
                        <span
                          className={`w-0.5 flex-1 ${steps[index + 1].done ? "bg-brand" : "bg-line"}`}
                          style={{ minHeight: "1.25rem" }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className={`text-[15px] font-semibold leading-6 ${step.done ? "text-ink" : "text-soft"}`}>
                        {step.label}
                        {step.current && <span className="badge badge-green ml-2">Now</span>}
                        <span className="sr-only">{step.done ? " (done)" : " (not yet)"}</span>
                      </p>
                      {step.detail && <p className="tnum text-sm text-soft">{step.detail}</p>}
                    </div>
                  </li>
                ))}
              </ol>

              {/* Driver controls */}
              {isDriver && stage === "upcoming" && (
                <div className="border-t border-line pt-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="brand"
                      size="lg"
                      className="sm:px-10"
                      onClick={() => changeStatus("ongoing")}
                      disabled={!canStartRide(ride) || Boolean(busy)}
                    >
                      {busy === "ongoing" && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                      Start ride
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={() => setConfirmAction("cancel-ride")}
                      disabled={Boolean(busy)}
                    >
                      Cancel ride
                    </Button>
                  </div>
                  {!canStartRide(ride) && startOpensAt && (
                    <p className="field-hint tnum">
                      You can start the ride from {formatRideTime(
                        `${startOpensAt.getHours()}:${String(startOpensAt.getMinutes()).padStart(2, "0")}`
                      )}{" "}
                      on {formatRideDate(ride.date)}, one hour before departure.
                    </p>
                  )}
                </div>
              )}

              {isDriver && stage === "ongoing" && (
                <div className="border-t border-line pt-4">
                  <Button
                    variant="brand"
                    size="lg"
                    className="w-full sm:w-auto sm:px-10"
                    onClick={() => changeStatus("completed")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "completed" && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                    Complete ride
                  </Button>
                </div>
              )}

              {/* Rider controls */}
              {role === "rider" && stage === "completed" && hasSeat && (
                <div className="border-t border-line pt-4">
                  {reviewed ? (
                    <p className="text-[15px] font-medium text-brand">Thanks, you've reviewed this trip.</p>
                  ) : (
                    <Button variant="brand" size="lg" onClick={() => setReviewing(true)}>
                      <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                      Rate {driver.name.split(" ")[0]}
                    </Button>
                  )}
                </div>
              )}

              {role === "rider" && stage === "upcoming" && booking?.status !== "cancelled" && (
                <div className="border-t border-line pt-4">
                  <Button variant="danger" onClick={() => setConfirmAction("cancel-booking")} disabled={Boolean(busy)}>
                    {hasSeat ? "Cancel booking" : "Withdraw request"}
                  </Button>
                </div>
              )}

              {role === "rider" && booking?.status === "cancelled" && stage !== "cancelled" && (
                <p className="border-t border-line pt-4 text-[15px] text-soft">
                  Your request for this ride is closed.
                </p>
              )}

              {role === "visitor" && stage === "upcoming" && (
                <div className="border-t border-line pt-4">
                  <Button
                    variant="brand"
                    size="lg"
                    className="w-full sm:w-auto sm:px-10"
                    onClick={requestSeat}
                    disabled={Boolean(busy) || ride.availableSeats <= 0}
                  >
                    {busy === "request" && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                    {ride.availableSeats <= 0 ? "No seats left" : "Request seat"}
                  </Button>
                </div>
              )}
            </section>

            {/* Passengers (driver only) */}
            {isDriver && (
              <section aria-labelledby="passengers-title">
                <h2 id="passengers-title" className="section-title border-b border-ink pb-2">
                  Passengers <span className="tnum font-normal text-soft">({passengers.length})</span>
                </h2>
                {passengers.length === 0 ? (
                  <p className="pt-3 text-[15px] text-soft">
                    Nobody has requested a seat yet. Riders who do will appear here.
                  </p>
                ) : (
                  <ul className="rows">
                    {passengers.map((passenger) => (
                      <li key={passenger.bookingId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <button
                          type="button"
                          onClick={() => setProfileId(passenger.rider._id)}
                          className="flex min-w-0 items-center gap-3 rounded-sm text-left"
                        >
                          <UserAvatar user={passenger.rider} />
                          <span className="min-w-0">
                            <span className="block truncate text-[15px] font-semibold text-ink">
                              {passenger.rider.name}
                            </span>
                            <span className="tnum flex items-center gap-1 text-sm text-soft">
                              <Star className="h-3.5 w-3.5 fill-current text-[#d99a00]" aria-hidden="true" />
                              {typeof passenger.rider.rating === "number" ? passenger.rider.rating.toFixed(1) : "–"}
                              <span className="ml-1 underline decoration-line underline-offset-4">View profile</span>
                            </span>
                          </span>
                        </button>
                        <div className="flex items-center gap-2">
                          <span className={`badge ${passenger.status === "pending" ? "badge-amber" : "badge-green"} capitalize`}>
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
                                onClick={() => openChat({ rideId: ride._id, recipient: passenger.rider })}
                                aria-label={`Chat with ${passenger.rider.name}`}
                              >
                                Chat
                              </Button>
                              {passenger.rider.mobile && (
                                <Button asChild size="sm" variant="quiet" className="h-10">
                                  <a href={`tel:+91${passenger.rider.mobile}`} aria-label={`Call ${passenger.rider.name}`}>
                                    <Phone className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                    Call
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
          <aside className="space-y-10">
            {!isDriver && (
              <section aria-labelledby="driver-title">
                <h2 id="driver-title" className="section-title border-b border-ink pb-2">
                  Your driver
                </h2>
                <button
                  type="button"
                  onClick={() => setProfileId(driver._id)}
                  className="mt-4 flex w-full items-center gap-3.5 rounded-sm text-left"
                >
                  <UserAvatar user={driver} size="lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-base font-bold text-ink">{driver.name}</span>
                    <span className="tnum flex items-center gap-1 text-sm text-soft">
                      <Star className="h-3.5 w-3.5 fill-current text-[#d99a00]" aria-hidden="true" />
                      {typeof driver.rating === "number" ? driver.rating.toFixed(1) : "–"}
                      <span className="ml-1 underline decoration-line underline-offset-4">View profile</span>
                    </span>
                  </span>
                </button>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {(driver.aadharVerified || driver.licenseVerified) && <VerifiedBadge />}
                  <VehicleBadge type={ride.vehicleType} />
                </div>
                {hasSeat && stage !== "cancelled" && (
                  <div className="mt-4 flex gap-2">
                    <Button variant="quiet" className="flex-1" onClick={() => openChat({ rideId: ride._id, recipient: driver })}>
                      Chat
                    </Button>
                    {driver.mobile && (
                      <Button asChild variant="quiet" className="flex-1">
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
              <section aria-labelledby="trip-safety-title">
                <h2 id="trip-safety-title" className="section-title border-b border-ink pb-2">
                  Safety
                </h2>
                <div className="mt-4 space-y-3">
                  <Button variant="destructive" size="lg" className="w-full font-bold" onClick={() => setSosOpen(true)}>
                    <Siren className="mr-2 h-5 w-5" aria-hidden="true" />
                    SOS
                  </Button>
                  <p className="text-sm leading-relaxed text-soft">
                    SOS lets you call 112, reach your trusted contacts and alert the RideBridge safety team.
                  </p>
                  <Button variant="quiet" className="w-full" onClick={shareTrip}>
                    <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Share trip details
                  </Button>
                </div>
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
