// Helpers shared by every screen that shows a ride

// Ride dates are stored as midnight UTC of the travel day and the time as
// "HH:MM", so the two have to be combined to know when a ride really leaves.
export const getRideDateTime = (ride) => {
  if (!ride?.date) return null;
  const day = new Date(ride.date);
  if (Number.isNaN(day.getTime())) return null;
  const [hours = 0, minutes = 0] = String(ride.time || "00:00")
    .split(":")
    .map(Number);
  return new Date(
    day.getUTCFullYear(),
    day.getUTCMonth(),
    day.getUTCDate(),
    hours || 0,
    minutes || 0
  );
};

// Where a ride is in its life: "upcoming" | "ongoing" | "completed" |
// "cancelled" | "expired" (its time passed but the driver never started it)
export const getRideStage = (ride) => {
  if (ride?.status === "ongoing") return "ongoing";
  if (ride?.status === "completed") return "completed";
  if (ride?.status === "cancelled") return "cancelled";
  const when = getRideDateTime(ride);
  // Give the driver a few hours after departure time to still start the ride
  if (when && when.getTime() + 6 * 60 * 60 * 1000 < Date.now()) return "expired";
  return "upcoming";
};

export const isRidePast = (ride) => {
  if (ride?.status === "ongoing") return false;
  if (ride?.status === "completed" || ride?.status === "cancelled") return true;
  const when = getRideDateTime(ride);
  return when ? when.getTime() < Date.now() : false;
};

// Drivers can start a ride from one hour before its departure time
export const canStartRide = (ride) => {
  if ((ride?.status || "upcoming") !== "upcoming") return false;
  const when = getRideDateTime(ride);
  if (!when) return false;
  const now = Date.now();
  return now >= when.getTime() - 60 * 60 * 1000 && now <= when.getTime() + 6 * 60 * 60 * 1000;
};

// "5 min ago", "3 h ago", "2 d ago", then a date
export const timeAgo = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

// "2025-03-14" for <input type="date"> without timezone drift
export const toDateInputValue = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

export const todayInputValue = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

export const formatRideDate = (date, options) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    ...(options || { weekday: "short", day: "numeric", month: "short" }),
  });
};

// "18:05" -> "6:05 PM"
export const formatRideTime = (time) => {
  if (!time || !/^\d{1,2}:\d{2}/.test(time)) return time || "";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

// A rider's bookings, reshaped into the ride objects the ride lists expect
export const bookingsToRides = (bookings = []) =>
  bookings
    .filter((booking) => booking.ride && booking.status !== "cancelled")
    .map((booking) => ({
      ...booking.ride,
      driver: booking.driver,
      bookingId: booking._id,
      bookingStatus: booking.status,
    }));

const isSeatTaken = (booking) =>
  booking.status === "confirmed" || booking.status === "completed";

// Totals for the dashboard stat cards, from the bookings collection
export const summariseBookings = (bookings = []) => {
  const taken = bookings.filter((b) => b.ride && isSeatTaken(b));
  return {
    confirmedCount: taken.length,
    totalValue: taken.reduce((sum, b) => sum + (Number(b.ride.price) || 0), 0),
    uniqueDrivers: new Set(taken.map((b) => b.driver?._id || b.driver)).size,
    pendingCount: bookings.filter((b) => b.status === "pending").length,
  };
};
