import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BellOff,
  CheckCheck,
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

const typeStyles = {
  booking_requested: { icon: UserPlus, tone: "text-amber-300 bg-amber-400/10" },
  booking_confirmed: { icon: CheckCircle2, tone: "text-emerald-300 bg-emerald-400/10" },
  booking_cancelled: { icon: XCircle, tone: "text-red-300 bg-red-400/10" },
  ride_started: { icon: Navigation, tone: "text-cyan-300 bg-cyan-400/10" },
  ride_completed: { icon: Flag, tone: "text-emerald-300 bg-emerald-400/10" },
  ride_cancelled: { icon: XCircle, tone: "text-red-300 bg-red-400/10" },
  new_message: { icon: MessageCircle, tone: "text-cyan-300 bg-cyan-400/10" },
  new_review: { icon: Star, tone: "text-amber-300 bg-amber-400/10" },
  sos_alert: { icon: Siren, tone: "text-red-300 bg-red-400/10" },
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
        className="relative flex h-11 w-11 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[4.25rem] z-50 overflow-hidden rounded-2xl border border-white/10 bg-[#0f1729] shadow-2xl shadow-black/60 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <h2 className="text-sm font-semibold text-white">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-cyan-300 hover:bg-white/5"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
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
            <div className="px-6 py-10 text-center">
              <BellOff className="mx-auto mb-3 h-8 w-8 text-slate-500" aria-hidden="true" />
              <p className="text-sm font-medium text-white">You're all caught up</p>
              <p className="mt-1 text-xs text-slate-400">
                Booking requests, confirmations and trip updates will show up here.
              </p>
            </div>
          ) : (
            <ul className="max-h-[min(26rem,70vh)] divide-y divide-white/5 overflow-y-auto">
              {notifications.map((notification) => {
                const style = typeStyles[notification.type] || { icon: Bell, tone: "text-slate-300 bg-white/5" };
                const Icon = style.icon;
                return (
                  <li
                    key={notification._id}
                    className={`group relative flex gap-3 px-4 py-3 ${notification.read ? "" : "bg-cyan-400/[0.06]"}`}
                  >
                    <span className={`mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${style.tone}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpen(notification)}
                      className="min-w-0 flex-1 rounded-md text-left"
                    >
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-white">{notification.title}</span>
                        {!notification.read && (
                          <span className="h-2 w-2 flex-shrink-0 rounded-full bg-cyan-400">
                            <span className="sr-only">Unread</span>
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-300">
                        {notification.message}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(notification.createdAt)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(notification._id)}
                      aria-label={`Dismiss notification: ${notification.title}`}
                      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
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
