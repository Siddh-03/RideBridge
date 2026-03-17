import React, { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import AddRideForm from "./AddRideForm";
import RideList from "./RideList";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api"; // Import api
import { toast } from "@/components/ui/use-toast"; // Import toast

const RideHistory = ({ rides = [], setRides = () => {} }) => {
  const { user } = useAuth();
  const [isAddingRide, setIsAddingRide] = useState(false);
  // Add state to manage which ride is being edited
  const [editingRide, setEditingRide] = useState(null);

  const [activeTab, setActiveTab] = useState(
    user?.userType === "driver" ? "active" : "upcoming"
  );

  // This function is called by AddRideForm AFTER the API call is successful
  const handleAddRide = (newRideFromDB) => {
    setRides((prev) => [newRideFromDB, ...(prev || [])]);
    setIsAddingRide(false);
  };

  // Function to handle opening the edit form (we re-use AddRideForm)
  const handleEditClick = (ride) => {
    setEditingRide(ride);
    setIsAddingRide(true); // Open the form
  };

  // This function is called by AddRideForm when it's in "edit" mode
  const handleUpdateRide = async (rideId, updatedData) => {
    try {
      const response = await api.put(`/rides/${rideId}`, updatedData);

      // Update the ride in your local state
      setRides((prevRides) =>
        prevRides.map((ride) => (ride._id === rideId ? response.data : ride))
      );

      toast({
        title: "Ride Updated",
        description: "Your ride has been successfully updated.",
      });
      setIsAddingRide(false); // Close the form
      setEditingRide(null); // Clear editing state
      return true; // Indicate success
    } catch (error) {
      toast({
        title: "Error Updating Ride",
        description: error.response?.data?.message || "Could not update ride.",
        variant: "destructive",
      });
      return false; // Indicate failure
    }
  };

  const handleDeleteRide = async (rideId) => {
    if (!window.confirm("Are you sure you want to delete this ride?")) {
      return;
    }
    try {
      // Use the rideId which should be the _id
      await api.delete(`/rides/${rideId}`);
      setRides((prevRides) => prevRides.filter((ride) => ride._id !== rideId));
      toast({
        title: "Ride Deleted",
        description: "Your ride has been successfully removed.",
      });
    } catch (error) {
      toast({
        title: "Error Deleting Ride",
        description: error.response?.data?.message || "Could not delete ride.",
        variant: "destructive",
      });
    }
  };

  // Corrected to use API
  const handleCancelBooking = async (rideId, bookingId) => {
    // Note: You might need to adjust this logic depending on your API
    // This assumes a rider cancels their *own* booking.
    if (!window.confirm("Are you sure you want to cancel this booking?")) {
      return;
    }
    try {
      // Find the booking ID for the current user
      const ride = rides.find((r) => r._id === rideId);
      const myBooking = ride?.bookings.find((b) => b.userId === user._id);

      if (!myBooking) {
        toast({ title: "Booking not found", variant: "destructive" });
        return;
      }

      await api.put(`/rides/${rideId}/bookings/${myBooking._id}`, {
        status: "cancelled",
      });

      // Update state to reflect cancellation
      setRides((prevRides) =>
        prevRides.map((r) =>
          r._id === rideId
            ? {
                ...r,
                bookings: r.bookings.filter((b) => b.userId !== user._id),
                // Add back seats if it was confirmed
                availableSeats:
                  myBooking.status === "confirmed"
                    ? r.availableSeats + myBooking.seatsBooked
                    : r.availableSeats,
              }
            : r
        )
      );

      toast({ title: "Booking Cancelled" });
    } catch (error) {
      toast({
        title: "Error Cancelling",
        description: error.response?.data?.message || "Could not cancel.",
        variant: "destructive",
      });
    }
  };

  const handleCancelAdd = () => {
    setIsAddingRide(false);
    setEditingRide(null);
  };

  // ... (tabs logic is fine) ...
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
  const activeRides = rides.filter((ride) => new Date(ride.date) >= now);
  const pastRides = rides.filter((ride) => new Date(ride.date) < now);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        {/* ... (Tabs section is fine) ... */}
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
            // Pass the state-updating functions to the form
            onAddRide={handleAddRide}
            onUpdateRide={handleUpdateRide}
            onCancel={handleCancelAdd}
            // Pass the ride data if we are editing
            existingRide={editingRide}
          />
        )}
      </AnimatePresence>

      <RideList
        rides={activeTab.includes("past") ? pastRides : activeRides}
        type={activeTab}
        userType={user?.userType}
        onDelete={handleDeleteRide}
        onEdit={handleEditClick} // Pass the edit function
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
};

export default RideHistory;
