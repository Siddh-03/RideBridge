import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Navigation, Siren } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import SosDialog from "@/components/safety/SosDialog";

// While one of the user's rides is in progress, keep the trip and the SOS
// button within reach on every page.
const ActiveTripBar = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();
  const [ride, setRide] = useState(null);
  const [sosOpen, setSosOpen] = useState(false);

  const userId = user?._id;
  const userType = user?.userType;

  const check = useCallback(async () => {
    if (!userId || userType === "admin") {
      setRide(null);
      return;
    }
    try {
      if (userType === "driver") {
        const res = await api.get("/rides/my-offered");
        const active = (res.data || []).find((r) => r.status === "ongoing");
        setRide(active ? { ...active, driverName: user?.name } : null);
      } else {
        const res = await api.get("/bookings/rider");
        const active = (res.data || []).find(
          (b) => b.ride?.status === "ongoing" && b.status === "confirmed"
        );
        setRide(active ? { ...active.ride, driverName: active.driver?.name } : null);
      }
    } catch (error) {
      // Leave the bar as it is; the trip page still works
    }
  }, [userId, userType, user?.name]);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (!socket) return;
    socket.on("rideStatus", check);
    return () => socket.off("rideStatus", check);
  }, [socket, check]);

  if (!ride || location.pathname === `/rides/${ride._id}`) return null;

  return (
    <>
      <div
        role="status"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-[#0d1a1a]/95 p-3 shadow-2xl shadow-black/50 backdrop-blur sm:inset-x-auto sm:bottom-6 sm:left-6 sm:max-w-sm"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Navigation className="h-5 w-5" aria-hidden="true" />
        </span>
        <Link to={`/rides/${ride._id}`} className="min-w-0 flex-1 rounded-md">
          <span className="block text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Ride in progress
          </span>
          <span className="block truncate text-sm font-medium text-white">
            {ride.from?.split(",")[0]} → {ride.to?.split(",")[0]}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSosOpen(true)}
          className="flex h-11 flex-shrink-0 items-center gap-1.5 rounded-xl bg-red-500 px-3.5 text-sm font-bold text-white transition-colors hover:bg-red-600"
        >
          <Siren className="h-4 w-4" aria-hidden="true" />
          SOS
        </button>
      </div>
      <SosDialog open={sosOpen} onOpenChange={setSosOpen} ride={ride} driverName={ride.driverName} />
    </>
  );
};

export default ActiveTripBar;
