import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatINR, formatRideDate, formatRideTime, getRideDateTime } from "@/lib/rideUtils";

const firstPart = (place) => String(place || "").split(",")[0].trim();

// "Today", "Tomorrow" or "Sat, 14 Dec"
const dayLabel = (ride) => {
  const when = getRideDateTime(ride);
  if (!when) return "";
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const days = Math.floor((when.getTime() - startOfToday.getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return formatRideDate(ride.date);
};

// The next few rides on the board, straight from the search API
const LeavingSoon = ({ offerHref }) => {
  const [rides, setRides] = useState(null); // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/rides/search")
      .then((res) => {
        if (!cancelled) setRides(Array.isArray(res.data) ? res.data.slice(0, 5) : []);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          setRides([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section aria-labelledby="leaving-soon-title">
      <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-2">
        <h2 id="leaving-soon-title" className="section-title">
          Leaving soon
        </h2>
        <Link to="/search" className="text-link text-sm">
          All rides
        </Link>
      </div>

      {rides === null ? (
        <div className="rows" role="status">
          <span className="sr-only">Loading rides…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4 py-3.5" aria-hidden="true">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 flex-1" />
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      ) : rides.length === 0 ? (
        <p className="py-4 text-[15px] leading-relaxed text-soft">
          {failed ? "We couldn't load the rides board just now. " : "No rides are posted for the coming days yet. "}
          Driving somewhere this week?{" "}
          <Link to={offerHref} className="text-link">
            Offer the first ride
          </Link>
          .
        </p>
      ) : (
        <ul className="rows">
          {rides.map((ride) => (
            <li key={ride._id}>
              <Link
                to={`/search?${new URLSearchParams({ from: firstPart(ride.from), to: firstPart(ride.to) }).toString()}`}
                className="group flex items-center gap-4 py-3"
              >
                <span className="w-[5.5rem] flex-shrink-0">
                  <span className="tnum block text-base font-bold leading-tight text-ink">
                    {formatRideTime(ride.time)}
                  </span>
                  <span className="block text-[13px] text-soft">{dayLabel(ride)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink group-hover:underline">
                    {firstPart(ride.from)} to {firstPart(ride.to)}
                  </span>
                  <span className="block truncate text-[13px] text-soft">
                    {ride.driver?.name ? `${ride.driver.name}, ` : ""}
                    {ride.availableSeats > 0
                      ? `${ride.availableSeats} ${ride.availableSeats === 1 ? "seat" : "seats"} left`
                      : "full"}
                  </span>
                </span>
                <span className="tnum flex-shrink-0 rounded-sm bg-sun px-1.5 text-[15px] font-bold text-ink">
                  {formatINR(ride.price)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default LeavingSoon;
