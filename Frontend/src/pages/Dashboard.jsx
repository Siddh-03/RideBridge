import React, { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Car, ClipboardList, Hourglass, Loader2, MessageSquare, ShieldCheck, Star, User } from "lucide-react";
import api from "@/lib/api";
import { bookingsToRides, summariseBookings } from "@/lib/rideUtils";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/Skeleton";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardStats from "@/components/dashboard/DashboardStats";
import RideHistory from "@/components/dashboard/RideHistory";
import UserInfo from "@/components/dashboard/UserInfo";
import Reviews from "@/components/dashboard/Reviews";
import BookingRequests from "@/components/dashboard/BookingRequests";
import Inbox from "@/components/chat/Inbox";
import SafetyCenter from "@/components/safety/SafetyCenter";
import { useSocket } from "@/contexts/SocketContext";

const sections = [
  { id: "rides", label: "My rides", icon: Car },
  { id: "bookings", label: "Bookings", icon: ClipboardList },
  { id: "inbox", label: "Inbox", icon: MessageSquare },
  { id: "profile", label: "Profile", icon: User },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "safety", label: "Safety", icon: ShieldCheck },
];

const sectionIds = sections.map((section) => section.id);

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [offeredRides, setOfferedRides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [openRideForm, setOpenRideForm] = useState(false);
  const { socket } = useSocket();

  // The open section lives in the URL (?tab=bookings) so links and
  // notifications can point straight at it
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeSection = sectionIds.includes(tabParam) ? tabParam : "rides";
  const setActiveSection = useCallback(
    (section) => setSearchParams(section === "rides" ? {} : { tab: section }, { replace: true }),
    [setSearchParams]
  );

  const userId = user?._id;
  const isDriver = user?.userType === "driver";

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const fetchData = async () => {
    if (isDriver) {
      const [ridesRes, bookingsRes] = await Promise.all([
        api.get("/rides/my-offered"),
        api.get("/bookings/driver"),
      ]);
      setOfferedRides(ridesRes.data);
      setBookings(bookingsRes.data);
    } else {
      const res = await api.get("/bookings/rider");
      setBookings(res.data);
    }
  };

  // Background refresh: no spinner, and failures are ignored
  const loadDataQuietly = () => {
    if (userId) fetchData().catch(() => {});
  };

  const loadData = useCallback(async () => {
    if (!userId) return;
    setDataLoading(true);
    setLoadError(false);
    try {
      if (isDriver) {
        const [ridesRes, bookingsRes] = await Promise.all([
          api.get("/rides/my-offered"),
          api.get("/bookings/driver"),
        ]);
        setOfferedRides(ridesRes.data);
        setBookings(bookingsRes.data);
      } else {
        // A rider's rides are the rides they have requested or booked
        const res = await api.get("/bookings/rider");
        setBookings(res.data);
      }
    } catch (error) {
      setLoadError(true);
    } finally {
      setDataLoading(false);
    }
  }, [userId, isDriver]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep rides and bookings fresh when something changes elsewhere
  useEffect(() => {
    if (!socket) return;
    const refresh = (payload) => {
      if (!payload?.type || payload.type !== "sos_alert") loadDataQuietly();
    };
    socket.on("rideStatus", refresh);
    socket.on("notification", refresh);
    return () => {
      socket.off("rideStatus", refresh);
      socket.off("notification", refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, userId, isDriver]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" aria-hidden="true" />
        <span className="sr-only">Loading your dashboard…</span>
      </div>
    );
  }

  const rides = isDriver ? offeredRides : bookingsToRides(bookings);
  const { pendingCount } = summariseBookings(bookings);

  const handlePrimaryAction = () => {
    if (isDriver) {
      setActiveSection("rides");
      setOpenRideForm(true);
    } else {
      navigate("/search");
    }
  };

  return (
    <>
      <Helmet>
        <title>Dashboard - RideBridge</title>
        <meta name="description" content="Manage your rides, messages, and profile on RideBridge." />
      </Helmet>

      <div className="container mx-auto max-w-6xl px-4 py-8">
        <DashboardHeader user={user} onPrimaryAction={handlePrimaryAction} />
        <DashboardStats rides={rides} bookings={bookings} user={user} loading={dataLoading} />

        {/* Requests waiting on the driver are the most time-sensitive thing here */}
        {isDriver && pendingCount > 0 && activeSection !== "bookings" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="flex items-center gap-2.5 text-sm text-amber-100">
              <Hourglass className="h-4 w-4 flex-shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                <strong className="font-semibold">
                  {pendingCount} {pendingCount === 1 ? "rider is" : "riders are"} waiting
                </strong>{" "}
                for your reply.
              </span>
            </p>
            <Button
              size="sm"
              className="bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300"
              onClick={() => setActiveSection("bookings")}
            >
              Review requests
            </Button>
          </motion.div>
        )}

        {/* Section tabs */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="no-scrollbar mb-6 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03] p-1"
        >
          {sections.map((section) => {
            const isActive = activeSection === section.id;
            const count = section.id === "bookings" ? pendingCount : 0;
            return (
              <button
                key={section.id}
                role="tab"
                id={`tab-${section.id}`}
                aria-selected={isActive}
                aria-controls="dashboard-panel"
                onClick={() => setActiveSection(section.id)}
                className={`flex min-h-[2.75rem] flex-shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-cyan-400 text-slate-950"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <section.icon className="h-4 w-4" aria-hidden="true" />
                {section.label}
                {count > 0 && (
                  <span
                    className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-xs font-semibold ${
                      isActive ? "bg-slate-950 text-cyan-300" : "bg-amber-400 text-slate-950"
                    }`}
                  >
                    {count}
                    <span className="sr-only"> pending</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Section content */}
        <motion.div
          key={activeSection}
          id="dashboard-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeSection}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeSection === "rides" &&
            (dataLoading ? (
              <ListSkeleton rows={2} />
            ) : (
              <RideHistory
                rides={rides}
                bookings={bookings}
                setOfferedRides={setOfferedRides}
                setBookings={setBookings}
                loadError={loadError}
                onRetry={loadData}
                openForm={openRideForm}
                onFormClosed={() => setOpenRideForm(false)}
              />
            ))}

          {activeSection === "bookings" && (
            <BookingRequests
              bookings={bookings}
              setBookings={setBookings}
              loading={dataLoading}
              loadError={loadError}
              onRetry={loadData}
            />
          )}

          {activeSection === "inbox" && <Inbox />}

          {activeSection === "profile" && <UserInfo />}

          {activeSection === "reviews" && <Reviews />}

          {activeSection === "safety" && <SafetyCenter />}
        </motion.div>
      </div>
    </>
  );
};

export default Dashboard;
