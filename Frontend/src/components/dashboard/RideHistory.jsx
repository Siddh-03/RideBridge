import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Plus, RotateCcw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import AddRideForm from "./AddRideForm";
import RideList from "./RideList";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import api from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { getRideDateTime, isRidePast } from "@/lib/rideUtils";

const byDeparture = (direction) => (a, b) =>
  direction * ((getRideDateTime(a)?.getTime() || 0) - (getRideDateTime(b)?.getTime() || 0));

const RideHistory = ({
  rides = [],
  bookings = [],
  setOfferedRides = () => {},
  setBookings = () => {},
  loadError = false,
  onRetry,
  openForm = false,
  onFormClosed = () => {},
}) => {
  const { user } = useAuth();
  const { openChat } = useChat();
  const isDriver = user?.userType === "driver";

  const [isAddingRide, setIsAddingRide] = useState(false);
  const [editingRide, setEditingRide] = useState(null);
  const [activeTab, setActiveTab] = useState("upcoming");
  // { type: "delete" | "cancel", ride }
  const [pendingAction, setPendingAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // The "Post a ride" button in the page header opens the form here
  useEffect(() => {
    if (openForm && isDriver) {
      setEditingRide(null);
      setIsAddingRide(true);
    }
  }, [openForm, isDriver]);

  const closeForm = () => {
    setIsAddingRide(false);
    setEditingRide(null);
    onFormClosed();
  };

  const handleAddRide = (newRide) => {
    setOfferedRides((prev) => [newRide, ...(prev || [])]);
    setActiveTab("upcoming");
  };

  const handleUpdateRide = async (rideId, updatedData) => {
    try {
      const response = await api.put(`/rides/${rideId}`, updatedData);
      setOfferedRides((prev) => prev.map((ride) => (ride._id === rideId ? response.data : ride)));
      toast({ title: "Ride updated", description: "Your changes are live." });
      return true;
    } catch (error) {
      toast({
        title: "Could not update ride",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    const { type, ride } = pendingAction;
    setActionLoading(true);
    try {
      if (type === "delete") {
        await api.delete(`/rides/${ride._id}`);
        setOfferedRides((prev) => prev.filter((r) => r._id !== ride._id));
        // Requests for a deleted ride are closed on the server too
        setBookings((prev) =>
          prev.map((b) => (b.ride?._id === ride._id ? { ...b, status: "cancelled" } : b))
        );
        toast({ title: "Ride deleted", description: "Riders with open requests have been notified." });
      } else {
        await api.put(`/bookings/${ride.bookingId}/cancel`);
        setBookings((prev) =>
          prev.map((b) => (b._id === ride.bookingId ? { ...b, status: "cancelled" } : b))
        );
        toast({ title: "Booking cancelled", description: "The driver has been notified." });
      }
      setPendingAction(null);
    } catch (error) {
      toast({
        title: type === "delete" ? "Could not delete ride" : "Could not cancel booking",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleChat = (ride) => {
    if (!ride.driver?._id) return;
    openChat({
      rideId: ride._id,
      recipient: {
        _id: ride.driver._id,
        name: ride.driver.name,
        avatarVersion: ride.driver.avatarVersion,
      },
    });
  };

  // How many riders are confirmed / waiting on each of the driver's rides
  const bookingCounts = useMemo(() => {
    const counts = {};
    bookings.forEach((booking) => {
      const rideId = booking.ride?._id;
      if (!rideId) return;
      counts[rideId] = counts[rideId] || { confirmed: 0, pending: 0 };
      if (booking.status === "confirmed" || booking.status === "completed") counts[rideId].confirmed += 1;
      if (booking.status === "pending") counts[rideId].pending += 1;
    });
    return counts;
  }, [bookings]);

  const upcomingRides = useMemo(
    () => rides.filter((ride) => !isRidePast(ride)).sort(byDeparture(1)),
    [rides]
  );
  const pastRides = useMemo(
    () => rides.filter((ride) => isRidePast(ride)).sort(byDeparture(-1)),
    [rides]
  );

  const tabs = [
    { id: "upcoming", label: "Upcoming", count: upcomingRides.length },
    { id: "past", label: "Past", count: pastRides.length },
  ];

  if (loadError) {
    return (
      <EmptyState
        tone="error"
        icon={WifiOff}
        title="We couldn't load your rides"
        description="Check your connection and try again."
        action={
          onRetry && (
            <Button variant="brand" onClick={onRetry}>
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2" role="group" aria-label="Filter rides by time">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="chip"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              <span className="opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        {isDriver && !isAddingRide && (
          <Button variant="soft" className="h-10" onClick={() => setIsAddingRide(true)}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Post a ride
          </Button>
        )}
      </div>

      <AnimatePresence>
        {isAddingRide && isDriver && (
          <AddRideForm
            key={editingRide?._id || "new"}
            onAddRide={handleAddRide}
            onUpdateRide={handleUpdateRide}
            onCancel={closeForm}
            existingRide={editingRide}
          />
        )}
      </AnimatePresence>

      <RideList
        rides={activeTab === "past" ? pastRides : upcomingRides}
        type={activeTab}
        userType={user?.userType}
        bookingCounts={bookingCounts}
        onDelete={(ride) => setPendingAction({ type: "delete", ride })}
        onEdit={(ride) => {
          setEditingRide(ride);
          setIsAddingRide(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onCancelBooking={(ride) => setPendingAction({ type: "cancel", ride })}
        onChat={handleChat}
        onPostRide={() => setIsAddingRide(true)}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => !open && !actionLoading && setPendingAction(null)}
        destructive
        loading={actionLoading}
        onConfirm={confirmPendingAction}
        title={pendingAction?.type === "delete" ? "Delete this ride?" : "Cancel this booking?"}
        description={
          pendingAction?.type === "delete"
            ? `Your ride from ${pendingAction.ride.from} to ${pendingAction.ride.to} will be removed and every rider who requested it will be told it is cancelled.`
            : pendingAction
            ? `You will give up your seat on the ride from ${pendingAction.ride.from} to ${pendingAction.ride.to}. Cancelling early gives someone else the chance to book.`
            : ""
        }
        confirmLabel={pendingAction?.type === "delete" ? "Delete ride" : "Cancel booking"}
      />
    </div>
  );
};

export default RideHistory;
