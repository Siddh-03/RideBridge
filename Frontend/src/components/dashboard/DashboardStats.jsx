import React from "react";
import { summariseBookings, formatINR } from "@/lib/rideUtils";

// Four running totals in one ruled strip
const DashboardStats = ({ rides = [], bookings = [], user, loading = false }) => {
  if (!user) return null;

  const isDriver = user.userType === "driver";
  const { confirmedCount, totalValue, uniqueDrivers } = summariseBookings(bookings);

  const stats = [
    {
      label: isDriver ? "Rides offered" : "Rides booked",
      value: isDriver ? rides.length : confirmedCount,
    },
    {
      label: isDriver ? "Passengers confirmed" : "Drivers met",
      value: isDriver ? confirmedCount : uniqueDrivers,
    },
    {
      label: isDriver ? "Cost shared with you" : "Total spent",
      value: formatINR(totalValue),
    },
    {
      label: "Your rating",
      value: typeof user.rating === "number" ? user.rating.toFixed(1) : "5.0",
      alwaysReady: true,
    },
  ];

  return (
    <dl className="mb-6 grid grid-cols-2 border-y border-line md:grid-cols-4">
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={`py-3.5 pr-4 ${index % 2 === 1 ? "border-l border-line pl-4" : ""} ${
            index >= 2 ? "max-md:border-t max-md:border-line" : ""
          } ${index === 2 ? "md:border-l md:border-line md:pl-4" : ""}`}
        >
          <dt className="truncate text-sm text-soft">{stat.label}</dt>
          <dd className="tnum mt-0.5 text-2xl font-bold text-ink">
            {loading && !stat.alwaysReady ? (
              <span className="skeleton mt-1 block h-7 w-12" aria-label="Loading" />
            ) : (
              stat.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default DashboardStats;
