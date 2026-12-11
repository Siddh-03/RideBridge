import React from "react";
import { motion } from "framer-motion";
import { Car, Users, IndianRupee, Star } from "lucide-react";
import { summariseBookings, formatINR } from "@/lib/rideUtils";

const DashboardStats = ({ rides = [], bookings = [], user }) => {
  if (!user) return null;

  const isDriver = user.userType === "driver";
  const { confirmedCount, totalValue, uniqueDrivers } = summariseBookings(bookings);

  const stats = [
    {
      icon: Car,
      label: isDriver ? "Rides Offered" : "Rides Booked",
      value: isDriver ? rides.length : confirmedCount,
      color: "text-cyan-400",
      borderColor: "border-cyan-400/20",
    },
    {
      icon: Users,
      label: user.userType === "driver" ? "Passengers" : "Drivers Met",
      value: isDriver ? confirmedCount : uniqueDrivers,
      color: "text-amber-400",
      borderColor: "border-amber-400/20",
    },
    {
      icon: IndianRupee,
      label: user.userType === "driver" ? "Earnings" : "Total Spent",
      value: formatINR(totalValue),
      color: "text-teal-400",
      borderColor: "border-teal-400/20",
    },
    {
      icon: Star,
      label: "Rating",
      value: user.rating?.toFixed(1) || "5.0",
      color: "text-amber-400",
      borderColor: "border-amber-400/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      {stats.map((stat, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.08 }}
          className={`stat-card border-l-2 ${stat.borderColor}`}
        >
          <stat.icon className={`w-5 h-5 mb-2 ${stat.color}`} />
          <div className="text-2xl font-bold text-white">{stat.value}</div>
          <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
};

export default DashboardStats;
