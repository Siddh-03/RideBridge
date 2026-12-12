import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import api from "@/lib/api";

// Brand green for the main series, amber-brown for the second
const SERIES = ["#0f6b4f", "#b06a00"];

const ChartSection = ({ title, children }) => (
  <section>
    <h3 className="section-title mb-3 border-b border-ink pb-2">{title}</h3>
    {children}
  </section>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="tnum rounded-md border border-line bg-white px-3 py-2 text-[13px] shadow-float">
      <p className="mb-0.5 text-soft">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="font-semibold text-ink">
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
        <Loader2 className="w-8 h-8 text-brand animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <p className="rounded-lg border border-danger/40 bg-danger-tint px-4 py-3 text-[15px] text-ink" role="alert">
        We couldn't load the platform statistics. Refresh the page to try again.
      </p>
    );
  }

  const figures = [
    { label: "Users", value: stats.totalUsers, note: `${stats.usersToday} today` },
    { label: "Drivers", value: stats.totalDrivers },
    { label: "Riders", value: stats.totalRiders },
    { label: "Rides", value: stats.totalRides, note: `${stats.ridesToday} today` },
    { label: "Active rides", value: stats.activeRides },
    { label: "Bookings", value: stats.totalBookings },
    { label: "Booked seat value", value: `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}` },
    { label: "Average rating", value: stats.avgRating },
    { label: "Reviews", value: stats.totalReviews },
    { label: "Aadhaar verified", value: stats.aadharVerified },
    { label: "Licence verified", value: stats.licenseVerified },
    { label: "Open SOS alerts", value: stats.openSosAlerts ?? 0, alert: (stats.openSosAlerts ?? 0) > 0 },
  ];

  const axisTick = { fontSize: 12, fill: "#5b6660" };

  return (
    <div className="space-y-10">
      {/* Figures */}
      <dl className="grid grid-cols-2 gap-x-6 border-t border-ink sm:grid-cols-3 lg:grid-cols-6">
        {figures.map((figure) => (
          <div key={figure.label} className="border-b border-line py-3">
            <dt className="text-sm text-soft">{figure.label}</dt>
            <dd className={`tnum mt-0.5 text-2xl font-bold ${figure.alert ? "text-danger" : "text-ink"}`}>
              {figure.value}
            </dd>
            {figure.note && <dd className="tnum text-[13px] text-soft">{figure.note}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
        <ChartSection title="Rides created, last 30 days">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={dailyRides} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#dfe4e1" />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "#c3cbc6" }} interval={4} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="rides" stroke={SERIES[0]} fill={SERIES[0]} fillOpacity={0.12} strokeWidth={2} name="Rides" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartSection>

        <ChartSection title="Sign-ups, last 30 days">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={userGrowth} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#dfe4e1" />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "#c3cbc6" }} interval={4} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 13, color: "#15201c" }} />
              <Line type="monotone" dataKey="drivers" stroke={SERIES[0]} strokeWidth={2} dot={false} name="Drivers" isAnimationActive={false} />
              <Line type="monotone" dataKey="riders" stroke={SERIES[1]} strokeWidth={2} dot={false} name="Riders" isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartSection>

        <ChartSection title="Vehicles on the platform">
          {vehicleDist.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(160, vehicleDist.length * 40)}>
              <BarChart data={vehicleDist} layout="vertical" margin={{ left: 0, right: 28, top: 8 }}>
                <CartesianGrid horizontal={false} stroke="#dfe4e1" />
                <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: "#c3cbc6" }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ ...axisTick, fill: "#15201c" }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                  tickFormatter={(name) => (name === "suv" ? "SUV" : String(name).charAt(0).toUpperCase() + String(name).slice(1))}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f4f6f5" }} />
                <Bar dataKey="value" fill={SERIES[0]} barSize={18} radius={[0, 3, 3, 0]} name="Drivers" isAnimationActive={false} label={{ position: "right", fontSize: 12, fill: "#15201c" }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-6 text-[15px] text-soft">No vehicle data yet.</p>
          )}
        </ChartSection>

        <ChartSection title="Most posted routes">
          {popularRoutes.length > 0 ? (
            <ol className="rows">
              {popularRoutes.map((route, i) => (
                <li key={route.route} className="flex items-baseline gap-3 py-2 text-[15px]">
                  <span className="tnum w-5 text-soft">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{String(route.route).replace(" → ", " to ")}</span>
                  <span className="tnum font-semibold text-ink">
                    {route.count} {route.count === 1 ? "ride" : "rides"}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-[15px] text-soft">No route data yet.</p>
          )}
        </ChartSection>
      </div>

      <ChartSection title="Value of rides posted, last 30 days (₹)">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={dailyRides} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} stroke="#dfe4e1" />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "#c3cbc6" }} interval={4} />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="revenue" stroke={SERIES[0]} fill={SERIES[0]} fillOpacity={0.12} strokeWidth={2} name="Ride value (₹)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartSection>
    </div>
  );
};

export default AdminOverview;
