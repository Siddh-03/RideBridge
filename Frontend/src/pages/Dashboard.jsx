import React, { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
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
  { id: "rides", label: "My rides" },
  { id: "bookings", label: "Bookings" },
  { id: "inbox", label: "Inbox" },
  { id: "profile", label: "Profile" },
  { id: "reviews", label: "Reviews" },
  { id: "safety", label: "Safety" },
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
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-hidden="true" />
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

      <div className="container mx-auto py-8">
        <DashboardHeader user={user} onPrimaryAction={handlePrimaryAction} />
        <DashboardStats rides={rides} bookings={bookings} user={user} loading={dataLoading} />

        {/* Requests waiting on the driver are the most time-sensitive thing here */}
        {isDriver && pendingCount > 0 && activeSection !== "bookings" && (
          <div className="mb-6 flex flex-col gap-3 rounded-lg border border-warn-line bg-warn-tint px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[15px] text-ink">
              <strong className="tnum font-bold">
                {pendingCount} {pendingCount === 1 ? "rider is" : "riders are"} waiting
              </strong>{" "}
              for your reply.
            </p>
            <Button size="sm" variant="quiet" className="h-10" onClick={() => setActiveSection("bookings")}>
              Review requests
            </Button>
          </div>
        )}

        {/* Section tabs */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="tabbar mb-6"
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
                className="tab"
              >
                {section.label}
                {count > 0 && (
                  <span className="tnum rounded-sm bg-warn-tint px-1.5 text-[13px] font-bold text-warn">
                    {count}
                    <span className="sr-only"> pending</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Section content */}
        <div
          key={activeSection}
          id="dashboard-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeSection}`}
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
        </div>
      </div>
    </>
  );
};

export default Dashboard;
