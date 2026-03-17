import React, { useEffect, useState } from "react";
import { Loader2, Check, X, Clock, MessageCircle, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { toast } from "@/components/ui/use-toast";

const BookingRequests = () => {
  const { user } = useAuth();
  const { openChat } = useChat();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const isDriver = user?.userType === "driver";

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      try {
        const endpoint = isDriver ? "/bookings/driver" : "/bookings/rider";
        const res = await api.get(endpoint);
        setBookings(res.data);
      } catch (error) {
        console.error("Failed to fetch bookings", error);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [isDriver]);

  const handleConfirm = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      await api.put(`/bookings/${bookingId}/confirm`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: "confirmed" } : b))
      );
      toast({ title: "Booking Confirmed!", description: "The rider has been notified and can now chat with you." });
    } catch (error) {
      toast({ title: "Error", description: error.response?.data?.message || "Failed to confirm", variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      await api.put(`/bookings/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: "cancelled" } : b))
      );
      toast({ title: "Booking Declined", description: "The rider has been notified." });
    } catch (error) {
      toast({ title: "Error", description: error.response?.data?.message || "Failed to cancel", variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleChat = (booking) => {
    const otherUser = isDriver ? booking.rider : booking.driver;
    openChat({
      rideId: booking.ride?._id,
      recipient: {
        _id: otherUser?._id,
        name: otherUser?.name,
      },
    });
  };

  if (loading) {
    return (
      <div className="glass-card p-16 flex justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  return (
    <div className="space-y-6">
      {/* Pending */}
      {pendingBookings.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending ({pendingBookings.length})
          </h3>
          <div className="space-y-3">
            {pendingBookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                isDriver={isDriver}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                onChat={handleChat}
                actionLoading={actionLoading}
              />
            ))}
          </div>
        </div>
      )}

      {/* Confirmed */}
      {confirmedBookings.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-teal-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Check className="w-4 h-4" />
            Confirmed ({confirmedBookings.length})
          </h3>
          <div className="space-y-3">
            {confirmedBookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                isDriver={isDriver}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                onChat={handleChat}
                actionLoading={actionLoading}
              />
            ))}
          </div>
        </div>
      )}

      {/* Cancelled */}
      {cancelledBookings.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-red-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <X className="w-4 h-4" />
            Declined ({cancelledBookings.length})
          </h3>
          <div className="space-y-3">
            {cancelledBookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                isDriver={isDriver}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                onChat={handleChat}
                actionLoading={actionLoading}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty */}
      {bookings.length === 0 && (
        <div className="glass-card p-12 text-center">
          <User className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-white mb-1">
            {isDriver ? "No booking requests yet" : "No ride requests yet"}
          </h3>
          <p className="text-sm text-slate-400">
            {isDriver
              ? "When riders request your rides, they'll appear here."
              : "When you request rides, your requests will appear here."}
          </p>
        </div>
      )}
    </div>
  );
};

const BookingCard = ({ booking, isDriver, onConfirm, onCancel, onChat, actionLoading }) => {
  const otherUser = isDriver ? booking.rider : booking.driver;
  const statusColors = {
    pending: "text-amber-400 border-amber-400/20 bg-amber-400/8",
    confirmed: "text-teal-400 border-teal-400/20 bg-teal-400/8",
    cancelled: "text-red-400 border-red-400/20 bg-red-400/8",
  };

  return (
    <div className="glass-card p-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* User info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 bg-cyan-400/10 border border-cyan-400/20 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-cyan-400 font-semibold text-sm">
              {otherUser?.name?.charAt(0)?.toUpperCase() || "?"}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-white font-medium text-sm truncate">
              {otherUser?.name || "Unknown"}
            </p>
            <p className="text-xs text-slate-400">
              {booking.ride?.from} → {booking.ride?.to}
            </p>
            {booking.ride?.date && (
              <p className="text-xs text-slate-500">
                {new Date(booking.ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} • {booking.ride.time} • ₹{booking.ride.price}
              </p>
            )}
          </div>
        </div>

        {/* Status & Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`badge text-xs ${statusColors[booking.status] || ""}`}>
            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
          </span>

          {booking.status === "pending" && isDriver && (
            <>
              <Button
                size="sm"
                onClick={() => onConfirm(booking._id)}
                disabled={actionLoading === booking._id}
                className="bg-teal-400/10 text-teal-400 hover:bg-teal-400/20 border border-teal-400/20 text-xs"
              >
                {actionLoading === booking._id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <><Check className="w-3 h-3 mr-1" />Confirm</>
                )}
              </Button>
              <Button
                size="sm"
                onClick={() => onCancel(booking._id)}
                disabled={actionLoading === booking._id}
                className="bg-red-400/10 text-red-400 hover:bg-red-400/20 border border-red-400/20 text-xs"
              >
                <X className="w-3 h-3 mr-1" />Decline
              </Button>
            </>
          )}

          {booking.status === "confirmed" && (
            <Button
              size="sm"
              onClick={() => onChat(booking)}
              className="bg-cyan-400/10 text-cyan-400 hover:bg-cyan-400/20 border border-cyan-400/20 text-xs"
            >
              <MessageCircle className="w-3 h-3 mr-1" />Chat
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingRequests;
