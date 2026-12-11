import React, { useState, useEffect } from "react";
import { Loader2, Users, Car, IndianRupee, Star, TrendingUp, Shield, UserCheck, CalendarDays } from "lucide-react";
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import api from "@/lib/api";

const COLORS = ["#22d3ee", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#ec4899"];

const StatCard = ({ icon: Icon, label, value, subValue, color, borderColor }) => (
  <div className={`stat-card border-l-2 ${borderColor}`}>
    <Icon className={`w-5 h-5 mb-2 ${color}`} />
    <div className="text-2xl font-bold text-white">{value}</div>
    <div className="text-xs text-slate-400 mt-1">{label}</div>
    {subValue && <div className="text-[11px] text-slate-400 mt-0.5">{subValue}</div>}
  </div>
);

const ChartCard = ({ title, children }) => (
  <div className="glass-card p-5">
    <h3 className="text-sm font-semibold text-white mb-4">{title}</h3>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-xs">
      <p className="text-slate-300 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }} className="font-medium">
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
};

const AdminOverview = () => {
  const [stats, setStats] = useState(null);
  const [dailyRides, setDailyRides] = useState([]);
  const [userGrowth, setUserGrowth] = useState([]);
  const [vehicleDist, setVehicleDist] = useState([]);
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, ridesRes, growthRes, vehicleRes, routesRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/daily-rides"),
          api.get("/admin/user-growth"),
          api.get("/admin/vehicle-distribution"),
          api.get("/admin/popular-routes"),
        ]);
        setStats(statsRes.data);
        setDailyRides(ridesRes.data);
        setUserGrowth(growthRes.data);
        setVehicleDist(vehicleRes.data);
        setPopularRoutes(routesRes.data);
      } catch (error) {
        console.error("Admin data fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <p className="glass-card px-6 py-10 text-center text-slate-300" role="alert">
        We couldn't load the platform statistics. Refresh the page to try again.
      </p>
    );
  }

  const statCards = [
    { icon: Users, label: "Total Users", value: stats.totalUsers, subValue: `${stats.usersToday} today`, color: "text-cyan-400", borderColor: "border-cyan-400/20" },
    { icon: Car, label: "Total Rides", value: stats.totalRides, subValue: `${stats.ridesToday} today`, color: "text-teal-400", borderColor: "border-teal-400/20" },
    { icon: Users, label: "Drivers", value: stats.totalDrivers, color: "text-amber-400", borderColor: "border-amber-400/20" },
    { icon: Users, label: "Riders", value: stats.totalRiders, color: "text-purple-400", borderColor: "border-purple-400/20" },
    { icon: Car, label: "Active Rides", value: stats.activeRides, color: "text-green-400", borderColor: "border-green-400/20" },
    { icon: IndianRupee, label: "Booked Seat Value", value: `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}`, color: "text-teal-400", borderColor: "border-teal-400/20" },
    { icon: Star, label: "Avg Rating", value: stats.avgRating, color: "text-amber-400", borderColor: "border-amber-400/20" },
    { icon: CalendarDays, label: "Total Bookings", value: stats.totalBookings, color: "text-pink-400", borderColor: "border-pink-400/20" },
    { icon: Star, label: "Reviews", value: stats.totalReviews, color: "text-cyan-400", borderColor: "border-cyan-400/20" },
    { icon: Shield, label: "Aadhaar Verified", value: stats.aadharVerified, color: "text-green-400", borderColor: "border-green-400/20" },
    { icon: UserCheck, label: "License Verified", value: stats.licenseVerified, color: "text-blue-400", borderColor: "border-blue-400/20" },
    { icon: TrendingUp, label: "Open SOS Alerts", value: stats.openSosAlerts ?? 0, color: "text-rose-400", borderColor: "border-rose-400/20" },
  ];

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {statCards.map((stat, i) => (
          <StatCard key={i} {...stat} />
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily Rides Line Chart */}
        <ChartCard title="Rides Created (Last 30 Days)">
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={dailyRides}>
              <defs>
                <linearGradient id="rideGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={4} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="rides" stroke="#22d3ee" fill="url(#rideGrad)" strokeWidth={2} name="Rides" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* User Growth Line Chart */}
        <ChartCard title="User Registrations (Last 30 Days)">
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={userGrowth}>
              <defs>
                <linearGradient id="driverGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="riderGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={4} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
              <Area type="monotone" dataKey="drivers" stroke="#f59e0b" fill="url(#driverGrad)" strokeWidth={2} name="Drivers" />
              <Area type="monotone" dataKey="riders" stroke="#8b5cf6" fill="url(#riderGrad)" strokeWidth={2} name="Riders" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Vehicle Distribution Pie */}
        <ChartCard title="Vehicle Type Distribution">
          {vehicleDist.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={vehicleDist}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {vehicleDist.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-500 text-sm text-center py-10">No vehicle data yet</p>
          )}
        </ChartCard>

        {/* Popular Routes Bar */}
        <ChartCard title="Top 10 Popular Routes">
          {popularRoutes.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={popularRoutes} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
                <YAxis type="category" dataKey="route" tick={{ fontSize: 9, fill: "#94a3b8" }} width={120} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#22d3ee" radius={[0, 4, 4, 0]} name="Rides" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-500 text-sm text-center py-10">No route data yet</p>
          )}
        </ChartCard>
      </div>

      {/* Revenue Chart */}
      <ChartCard title="Value of Rides Posted (Last 30 Days)">
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={dailyRides}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#revGrad)" strokeWidth={2} name="Ride value (₹)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};

export default AdminOverview;
