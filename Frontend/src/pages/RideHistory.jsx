import React, { useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import AddRideForm from "./AddRideForm";
import RideList from "./RideList";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const RideHistory = ({ initialRides, onRidesChange, isLoading }) => {
  const { user } = useAuth();
  const [rides, setRides] = useState(initialRides);
  const [isAddingRide, setIsAddingRide] = useState(false);
  const [activeTab, setActiveTab] = useState(
    user?.userType === "driver" ? "active" : "upcoming"
  );

  useEffect(() => {
    setRides(initialRides);
  }, [initialRides]);

  const handleAddRide = async (newRideData) => {
    try {
      await api.post("/rides", newRideData);
      toast({
        title: "Ride Added!",
        description: "Your new ride has been successfully posted.",
      });
      setIsAddingRide(false);
      onRidesChange(); // Tell the parent Dashboard to re-fetch rides
    } catch (error) {
      console.error("Failed to add ride", error);
      // Error toast is handled by api.js interceptor
    }
  };

  const handleDeleteRide = async (rideId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this ride? This cannot be undone."
      )
    )
      return;
    try {
      await api.delete(`/rides/${rideId}`);
      toast({
        title: "Ride Deleted",
        description: "The ride has been removed.",
      });
      onRidesChange(); // Re-fetch rides
    } catch (error) {
      console.error("Failed to delete ride", error);
    }
  };

  const handleCancelBooking = async (ride) => {
    if (
      !window.confirm(
        "Are you sure you want to cancel your booking for this ride?"
      )
    )
      return;

    try {
      const booking = ride.bookings.find((b) => b.userId === user._id);
      if (!booking) {
        toast({ title: "Booking not found", variant: "destructive" });
        return;
      }

      await api.put(`/rides/${ride._id}/bookings/${booking._id}`, {
        status: "cancelled",
      });
      toast({
        title: "Booking Cancelled",
        description: "Your seat has been cancelled.",
      });
      onRidesChange(); // Re-fetch rides
    } catch (error) {
      console.error("Failed to cancel booking", error);
    }
  };

  const driverTabs = [
    { id: "active", label: "Active Rides" },
    { id: "past", label: "Past Rides" },
  ];
  const riderTabs = [
    { id: "upcoming", label: "Upcoming Rides" },
    { id: "past", label: "Past Rides" },
  ];
  const tabs = user?.userType === "driver" ? driverTabs : riderTabs;

  const now = new Date();
  const activeRides = (rides || []).filter(
    (ride) => new Date(ride.date) >= now
  );
  const pastRides = (rides || []).filter((ride) => new Date(ride.date) < now);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex space-x-2 glass-effect rounded-xl p-1">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              variant={activeTab === tab.id ? "default" : "ghost"}
              className={`${
                activeTab === tab.id
                  ? "bg-cyan-400 text-slate-900"
                  : "text-white hover:bg-white/10 hover:text-white"
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        {user?.userType === "driver" && !isAddingRide && (
          <Button
            onClick={() => setIsAddingRide(true)}
            className="btn-primary text-white border-0"
          >
            <Plus className="w-5 h-5 mr-2" /> Add New Ride
          </Button>
        )}
      </div>

      <AnimatePresence>
        {isAddingRide && user?.userType === "driver" && (
          <AddRideForm
            onAddRide={handleAddRide}
            onCancel={() => setIsAddingRide(false)}
          />
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="flex justify-center items-center py-20 glass-effect rounded-xl">
          <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
        </div>
      ) : (
        <RideList
          rides={activeTab.includes("past") ? pastRides : activeRides}
          type={activeTab}
          userType={user?.userType}
          onDelete={handleDeleteRide}
          onCancelBooking={handleCancelBooking}
        />
      )}
    </div>
  );
};

export default RideHistory;
