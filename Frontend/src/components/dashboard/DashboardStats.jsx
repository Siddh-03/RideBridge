import React from "react";
import { motion } from "framer-motion";
import { Car, Users, IndianRupee, Star } from "lucide-react";
import { summariseBookings, formatINR } from "@/lib/rideUtils";

const DashboardStats = ({ rides = [], bookings = [], user, loading = false }) => {
  if (!user) return null;

  const isDriver = user.userType === "driver";
  const { confirmedCount, totalValue, uniqueDrivers } = summariseBookings(bookings);

  const stats = [
    {
      icon: Car,
      label: isDriver ? "Rides offered" : "Rides booked",
      value: isDriver ? rides.length : confirmedCount,
      tone: "text-cyan-300 bg-cyan-400/10 border-cyan-400/20",
    },
    {
      icon: Users,
      label: isDriver ? "Passengers confirmed" : "Drivers met",
      value: isDriver ? confirmedCount : uniqueDrivers,
      tone: "text-teal-300 bg-teal-400/10 border-teal-400/20",
    },
    {
      icon: IndianRupee,
      label: isDriver ? "Cost shared with you" : "Total spent",
      value: formatINR(totalValue),
      tone: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
    },
    {
      icon: Star,
      label: "Your rating",
      value: typeof user.rating === "number" ? user.rating.toFixed(1) : "5.0",
      tone: "text-amber-300 bg-amber-400/10 border-amber-400/20",
      alwaysReady: true,
    },
  ];

  return (
    <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.06 }}
          className="stat-card flex items-center gap-3.5"
        >
          <span
            className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border ${stat.tone}`}
          >
            <stat.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="truncate text-xs text-slate-400">{stat.label}</dt>
            <dd className="font-display text-xl font-bold text-white md:text-2xl">
              {loading && !stat.alwaysReady ? (
                <span className="skeleton mt-1 block h-6 w-12" aria-label="Loading" />
              ) : (
                stat.value
              )}
            </dd>
          </div>
        </motion.div>
      ))}
    </dl>
  );
};

export default DashboardStats;
