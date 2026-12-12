import React from "react";
import { Link } from "react-router-dom";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { formatINR, formatRideDate, formatRideTime } from "@/lib/rideUtils";

export const vehicleLabel = (type) => {
  if (!type) return "";
  if (type === "suv") return "SUV";
  return type.charAt(0).toUpperCase() + type.slice(1);
};

// Vehicle type as plain text
export const VehicleBadge = ({ type }) => {
  if (!type) return null;
  return <span className="text-sm text-soft">{vehicleLabel(type)}</span>;
};

// Seats left. Yellow when the ride is nearly full, so it reads as "act now".
export const SeatsBadge = ({ seats }) => {
  if (seats <= 0) return <span className="badge badge-red">Full</span>;
  if (seats <= 2) {
    return <span className="badge badge-sun">{seats === 1 ? "Last seat" : "2 seats left"}</span>;
  }
  return <span className="text-sm text-soft">{seats} seats left</span>;
};

// Vertical "from, to" line used on ride rows and the trip page
export const RouteStops = ({ from, to }) => (
  <div className="flex min-w-0 gap-3">
    <div className="flex flex-col items-center py-[7px]" aria-hidden="true">
      <span className="route-dot" />
      <span className="route-track" />
      <span className="route-dot destination" />
    </div>
    <div className="min-w-0 flex-1 space-y-1.5">
      <p className="truncate text-base font-semibold text-ink" title={from}>
        <span className="sr-only">From </span>
        {from}
      </p>
      <p className="truncate text-base font-semibold text-ink" title={to}>
        <span className="sr-only">To </span>
        {to}
      </p>
    </div>
  </div>
);

// Column widths shared by the results header and every row
export const RIDE_ROW_COLUMNS =
  "lg:grid-cols-[6.5rem_minmax(0,1fr)_13rem_8.5rem_4.5rem_10.5rem]";

/**
 * One ride in the search results, laid out as a timetable row.
 * bookingStatus: undefined | "pending" | "confirmed" | "cancelled"
 */
const RideCard = ({
  ride,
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

  let status = null;
  let action;
  if (isOwnRide) {
    action = (
      <Button asChild variant="quiet" className="w-full md:w-auto">
        <Link to="/dashboard">Manage your ride</Link>
      </Button>
    );
  } else if (bookingStatus === "confirmed") {
    status = <span className="badge badge-green">Seat confirmed</span>;
    action = (
      <Button variant="soft" className="w-full md:w-auto" onClick={() => onChat(ride)}>
        Chat with driver
      </Button>
    );
  } else if (bookingStatus === "pending") {
    status = <span className="badge badge-amber">Waiting for driver</span>;
    action = (
      <Button asChild variant="quiet" className="w-full md:w-auto">
        <Link to="/dashboard">View request</Link>
      </Button>
    );
  } else if (bookingStatus === "cancelled") {
    status = <span className="badge badge-red">Request closed</span>;
    action = null;
  } else if (isFull) {
    action = (
      <Button variant="quiet" className="w-full md:w-auto" disabled>
        No seats left
      </Button>
    );
  } else if (!isLoggedIn) {
    action = (
      <Button asChild variant="brand" className="w-full md:w-auto">
        <Link to={loginHref}>Log in to request</Link>
      </Button>
    );
  } else {
    action = (
      <Button
        variant="brand"
        className="w-full md:w-auto"
        onClick={() => onRequest(ride._id)}
        disabled={isRequesting}
      >
        {isRequesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {isRequesting ? "Sending…" : "Request seat"}
      </Button>
    );
  }

  const details = [
    vehicleLabel(ride.vehicleType),
    ride.distanceKm > 0 ? `about ${ride.distanceKm} km` : "",
    ride.frequency === "daily" ? "runs daily" : "",
  ].filter(Boolean);

  // Below the lg breakpoint the row stacks: time and price, route, driver and
  // seats, then the button. From lg up it is one timetable line.
  return (
    <article
      className={`grid grid-cols-[1fr_auto] gap-x-5 gap-y-3 py-4 lg:items-center ${RIDE_ROW_COLUMNS}`}
      aria-label={`Ride from ${ride.from} to ${ride.to}`}
    >
      {/* Departure */}
      <div className="order-1 lg:order-none">
        <p className="tnum text-xl font-bold leading-tight text-ink">{formatRideTime(ride.time)}</p>
        <p className="text-sm text-soft">{formatRideDate(ride.date)}</p>
      </div>

      {/* Route */}
      <div className="order-3 col-span-2 min-w-0 lg:order-none lg:col-span-1">
        <RouteStops from={ride.from} to={ride.to} />
        {details.length > 0 && <p className="mt-1 pl-[21px] text-sm text-soft">{details.join(" · ")}</p>}
      </div>

      {/* Driver */}
      <div className="order-4 flex min-w-0 items-center gap-2.5 lg:order-none">
        <UserAvatar user={driver} size="sm" />
        <div className="min-w-0">
          {onViewProfile && driver._id ? (
            <button
              type="button"
              onClick={() => onViewProfile(driver._id)}
              className="block max-w-full truncate rounded-sm text-left text-[15px] font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
              aria-label={`View ${driver.name}'s profile`}
            >
              {driver.name || "Driver"}
            </button>
          ) : (
            <p className="truncate text-[15px] font-semibold text-ink">{driver.name || "Driver"}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-2.5 text-[13px] text-soft">
            {typeof driver.rating === "number" && (
              <span className="tnum flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-current text-[#d99a00]" aria-hidden="true" />
                <span className="sr-only">Rating</span>
                {driver.rating.toFixed(1)}
              </span>
            )}
            {isVerified && <VerifiedBadge />}
          </div>
        </div>
      </div>

      {/* Seats left, or where this rider's request stands */}
      <div className="order-5 self-center justify-self-end lg:order-none lg:justify-self-start">
        {status || <SeatsBadge seats={ride.availableSeats} />}
      </div>

      {/* Price */}
      <p className="order-2 text-right leading-tight lg:order-none">
        <span className="tnum inline-block rounded-sm bg-sun px-1.5 text-xl font-bold text-ink">
          {formatINR(ride.price)}
        </span>
        <span className="mt-0.5 block text-[13px] text-soft lg:hidden">per seat</span>
      </p>

      <div className="order-6 col-span-2 lg:order-none lg:col-span-1 lg:justify-self-end">{action}</div>
    </article>
  );
};

export default RideCard;
