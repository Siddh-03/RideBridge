import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import api from "@/lib/api";
import { bookingsToRides } from "@/lib/rideUtils";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardStats from "@/components/dashboard/DashboardStats";
import RideHistory from "@/components/dashboard/RideHistory";
import UserInfo from "@/components/dashboard/UserInfo";
import Reviews from "@/components/dashboard/Reviews";
import BookingRequests from "@/components/dashboard/BookingRequests";
import Inbox from "@/components/chat/Inbox";

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [rides, setRides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [ridesLoading, setRidesLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("rides");

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;

    const fetchRides = async () => {
      setRidesLoading(true);
      try {
        if (user.userType === "driver") {
          const [ridesRes, bookingsRes] = await Promise.all([
            api.get("/rides/my-offered"),
            api.get("/bookings/driver"),
          ]);
          setRides(ridesRes.data);
          setBookings(bookingsRes.data);
        } else {
          // A rider's rides are the rides they have requested or booked
          const res = await api.get("/bookings/rider");
          setBookings(res.data);
          setRides(bookingsToRides(res.data));
        }
      } catch (error) {
        console.error("Failed to fetch rides", error);
      } finally {
        setRidesLoading(false);
      }
    };

    fetchRides();
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  const sections = [
    { id: "rides", label: "My Rides" },
    { id: "bookings", label: "Bookings" },
    { id: "inbox", label: "Inbox" },
    { id: "profile", label: "Profile" },
    { id: "reviews", label: "Reviews" },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard - RideBridge</title>
        <meta name="description" content="Manage your rides, messages, and profile on RideBridge." />
      </Helmet>

      <div className="container mx-auto px-4 py-8">
        <DashboardHeader user={user} />
        <DashboardStats rides={rides} bookings={bookings} user={user} />

        {/* Section Tabs */}
        <div className="flex gap-1 bg-white/[0.03] border border-white/5 rounded-xl p-1 mb-6 overflow-x-auto">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`flex-shrink-0 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeSection === section.id
                  ? "bg-cyan-400 text-slate-950"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>

        {/* Section Content */}
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeSection === "rides" && (
            ridesLoading ? (
              <div className="glass-card p-16 flex justify-center">
                <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              </div>
            ) : (
              <RideHistory rides={rides} setRides={setRides} />
            )
          )}

          {activeSection === "bookings" && <BookingRequests />}

          {activeSection === "inbox" && <Inbox />}

          {activeSection === "profile" && <UserInfo />}

          {activeSection === "reviews" && <Reviews />}
        </motion.div>
      </div>
    </>
  );
};

export default Dashboard;
