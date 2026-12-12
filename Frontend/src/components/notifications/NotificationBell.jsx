import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,

  CheckCircle2,
  Flag,
  MessageCircle,
  Navigation,
  Siren,
  Star,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { useNotifications } from "@/contexts/NotificationContext";
import { useAuth } from "@/contexts/AuthContext";
import { timeAgo } from "@/lib/rideUtils";
import { tidyTitle } from "@/lib/text";

const typeStyles = {
  booking_requested: { icon: UserPlus, tone: "text-warn" },
  booking_confirmed: { icon: CheckCircle2, tone: "text-brand" },
  booking_cancelled: { icon: XCircle, tone: "text-danger" },
  ride_started: { icon: Navigation, tone: "text-brand" },
  ride_completed: { icon: Flag, tone: "text-brand" },
  ride_cancelled: { icon: XCircle, tone: "text-danger" },
  new_message: { icon: MessageCircle, tone: "text-ink" },
  new_review: { icon: Star, tone: "text-warn" },
  sos_alert: { icon: Siren, tone: "text-danger" },
};

const NotificationBell = () => {
  const { user } = useAuth();
  const { notifications, unreadCount, loading, markRead, markAllRead, remove } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const navigate = useNavigate();

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  // Where tapping a notification should take the user
  const targetFor = (notification) => {
    if (notification.type === "sos_alert") return "/admin?tab=safety";
    if (notification.type === "booking_requested") return "/dashboard?tab=bookings";
    if (notification.type === "booking_cancelled" && !notification.rideId) return "/dashboard?tab=bookings";
    if (notification.rideId) return `/rides/${notification.rideId}`;
    return "/dashboard";
  };

  const handleOpen = (notification) => {
    if (!notification.read) markRead(notification._id);
    setOpen(false);
    navigate(targetFor(notification));
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="tnum absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[4.25rem] z-50 overflow-hidden rounded-lg border border-[#c3cbc6] bg-white shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold text-ink">Notifications</h2>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-link text-sm">
                Mark all read
              </button>
            )}
          </div>

          {loading && notifications.length === 0 ? (
            <div className="space-y-3 p-4" role="status">
              <span className="sr-only">Loading notifications…</span>
              <div className="skeleton h-12" />
              <div className="skeleton h-12" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-5">
              <p className="text-[15px] font-semibold text-ink">Nothing new</p>
              <p className="mt-1 text-sm text-soft">
                Booking requests, confirmations and trip updates will show up here.
              </p>
            </div>
          ) : (
            <ul className="max-h-[min(26rem,70vh)] divide-y divide-line overflow-y-auto">
              {notifications.map((notification) => {
                const style = typeStyles[notification.type] || { icon: Bell, tone: "text-soft" };
                const Icon = style.icon;
                return (
                  <li
                    key={notification._id}
                    className={`relative flex gap-3 px-4 py-3 ${notification.read ? "" : "bg-brand-tint"}`}
                  >
                    <Icon className={`mt-0.5 h-[18px] w-[18px] flex-shrink-0 ${style.tone}`} aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => handleOpen(notification)}
                      className="min-w-0 flex-1 rounded-sm text-left"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-[15px] text-ink ${notification.read ? "font-medium" : "font-bold"}`}>
                          {tidyTitle(notification.title)}
                        </span>
                        {!notification.read && (
                          <span className="h-2 w-2 flex-shrink-0 rounded-full bg-brand">
                            <span className="sr-only">Unread</span>
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-soft">
                        {notification.message}
                      </span>
                      <span className="tnum mt-1 block text-[13px] text-soft">{timeAgo(notification.createdAt)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(notification._id)}
                      aria-label={`Dismiss notification: ${tidyTitle(notification.title)}`}
                      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-soft hover:bg-surface hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
