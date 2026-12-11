import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike,
  Bus,
  Car,
  CalendarDays,
  Check,
  Clock,
  Hourglass,
  Loader2,
  LogIn,
  MessageCircle,
  Repeat,
  Route,
  Send,
  Star,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { formatINR, formatRideDate, formatRideTime } from "@/lib/rideUtils";

const vehicleIcons = { bike: Bike, van: Bus };

export const VehicleBadge = ({ type }) => {
  if (!type) return null;
  const Icon = vehicleIcons[type] || Car;
  return (
    <span className="badge capitalize">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {type === "suv" ? "SUV" : type}
    </span>
  );
};

export const SeatsBadge = ({ seats }) => {
  if (seats <= 0) return <span className="badge badge-red">Full</span>;
  return (
    <span className={`badge ${seats === 1 ? "badge-amber" : ""}`}>
      <Users className="h-3 w-3" aria-hidden="true" />
      {seats === 1 ? "Last seat" : `${seats} seats left`}
    </span>
  );
};

// Vertical "from → to" line used on ride cards
export const RouteStops = ({ from, to, time }) => (
  <div className="flex min-w-0 gap-3.5">
    <div className="flex flex-col items-center py-1.5" aria-hidden="true">
      <span className="route-dot" />
      <span className="route-track" />
      <span className="route-dot destination" />
    </div>
    <div className="min-w-0 flex-1 space-y-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          From{time ? ` · ${formatRideTime(time)}` : ""}
        </p>
        <p className="truncate text-base font-semibold text-white" title={from}>
          {from}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">To</p>
        <p className="truncate text-base font-semibold text-white" title={to}>
          {to}
        </p>
      </div>
    </div>
  </div>
);

/**
 * A ride in the search results.
 * bookingStatus: undefined | "pending" | "confirmed" | "cancelled"
 */
const RideCard = ({
  ride,
  index = 0,
  isLoggedIn,
  isOwnRide,
  bookingStatus,
  isRequesting,
  onRequest,
  onChat,
  onViewProfile,
  loginHref = "/login",
}) => {
  const driver = ride.driver || {};
  const isFull = ride.availableSeats <= 0;
  const isVerified = driver.aadharVerified || driver.licenseVerified;

  let action;
  if (isOwnRide) {
    action = (
      <Button asChild variant="quiet" className="h-11 w-full md:w-auto">
        <Link to="/dashboard">Manage your ride</Link>
      </Button>
    );
  } else if (bookingStatus === "confirmed") {
    action = (
      <div className="flex w-full flex-col items-stretch gap-2 md:items-end">
        <span className="badge badge-green self-start md:self-end">
          <Check className="h-3 w-3" aria-hidden="true" /> Seat confirmed
        </span>
        <Button variant="soft" className="h-11" onClick={() => onChat(ride)}>
          <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          Chat with driver
        </Button>
      </div>
    );
  } else if (bookingStatus === "pending") {
    action = (
      <div className="flex w-full flex-col items-stretch gap-2 md:items-end">
        <span className="badge badge-amber self-start md:self-end">
          <Hourglass className="h-3 w-3" aria-hidden="true" /> Waiting for driver
        </span>
        <Button asChild variant="quiet" className="h-11">
          <Link to="/dashboard">View request</Link>
        </Button>
      </div>
    );
  } else if (bookingStatus === "cancelled") {
    action = <span className="badge badge-red">Request closed</span>;
  } else if (isFull) {
    action = (
      <Button variant="quiet" className="h-11 w-full md:w-auto" disabled>
        No seats left
      </Button>
    );
  } else if (!isLoggedIn) {
    action = (
      <Button asChild variant="brand" className="h-11 w-full md:w-auto">
        <Link to={loginHref}>
          <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
          Log in to request
        </Link>
      </Button>
    );
  } else {
    action = (
      <Button
        variant="brand"
        className="h-11 w-full md:w-auto"
        onClick={() => onRequest(ride._id)}
        disabled={isRequesting}
      >
        {isRequesting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="mr-2 h-4 w-4" aria-hidden="true" />
        )}
        {isRequesting ? "Sending…" : "Request seat"}
      </Button>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
      className="glass-card interactive overflow-hidden"
      aria-label={`Ride from ${ride.from} to ${ride.to}`}
    >
      <div className="flex flex-col md:flex-row">
        {/* Trip */}
        <div className="min-w-0 flex-1 p-5">
          <div className="flex items-start justify-between gap-4">
            <RouteStops from={ride.from} to={ride.to} time={ride.time} />
            <div className="flex-shrink-0 text-right md:hidden">
              <p className="font-display text-2xl font-bold text-white">{formatINR(ride.price)}</p>
              <p className="text-xs text-slate-400">per seat</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="badge">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              {formatRideDate(ride.date)}
            </span>
            <span className="badge">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatRideTime(ride.time)}
            </span>
            <VehicleBadge type={ride.vehicleType} />
            <SeatsBadge seats={ride.availableSeats} />
            {ride.distanceKm > 0 && (
              <span className="badge">
                <Route className="h-3 w-3" aria-hidden="true" />≈ {ride.distanceKm} km
              </span>
            )}
            {ride.frequency === "daily" && (
              <span className="badge badge-teal">
                <Repeat className="h-3 w-3" aria-hidden="true" /> Daily
              </span>
            )}
          </div>
        </div>

        <div className="ticket-divider mx-5 md:mx-0 md:my-5" aria-hidden="true" />

        {/* Driver, price and action */}
        <div className="flex flex-col justify-between gap-4 p-5 md:w-72">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar user={driver} />
              <div className="min-w-0">
                {onViewProfile && driver._id ? (
                  <button
                    type="button"
                    onClick={() => onViewProfile(driver._id)}
                    className="block max-w-full truncate rounded text-left text-sm font-semibold text-white underline-offset-2 hover:text-cyan-300 hover:underline"
                    aria-label={`View ${driver.name}'s profile`}
                  >
                    {driver.name || "Driver"}
                  </button>
                ) : (
                  <p className="truncate text-sm font-semibold text-white">
                    {driver.name || "Driver"}
                  </p>
                )}
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {typeof driver.rating === "number" && (
                    <span className="flex items-center gap-1 text-xs text-slate-300">
                      <Star className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                      <span className="sr-only">Rating</span>
                      {driver.rating.toFixed(1)}
                    </span>
                  )}
                  {isVerified && <VerifiedBadge className="px-2 py-0.5 text-[11px]" />}
                </div>
              </div>
            </div>
            <div className="hidden flex-shrink-0 text-right md:block">
              <p className="font-display text-2xl font-bold text-white">{formatINR(ride.price)}</p>
              <p className="text-xs text-slate-400">per seat</p>
            </div>
          </div>

          <div className="flex md:justify-end">{action}</div>
        </div>
      </div>
    </motion.article>
  );
};

export default RideCard;
