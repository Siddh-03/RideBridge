import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { tidyTitle } from "@/lib/text";
import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  loading: false,
  refresh: () => {},
  markRead: () => {},
  markAllRead: () => {},
  remove: () => {},
});

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const userId = user?._id;

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.get("/notifications");
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      // The bell simply stays as it was; nothing to interrupt the user for
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Load when someone signs in, clear when they sign out
  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    refresh();
  }, [userId, refresh]);

  // Catch up after the tab has been in the background
  useEffect(() => {
    if (!userId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [userId, refresh]);

  // New notifications arrive live over the socket
  useEffect(() => {
    if (!socket) return;
    const onNotification = (notification) => {
      setNotifications((prev) =>
        prev.some((n) => n._id === notification._id) ? prev : [notification, ...prev].slice(0, 30)
      );
      toast({ title: tidyTitle(notification.title), description: notification.message });
    };
    socket.on("notification", onNotification);
    return () => socket.off("notification", onNotification);
  }, [socket]);

  const markRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    try {
      await api.put(`/notifications/${id}/read`);
    } catch (error) {
      // It will show as unread again on the next refresh
    }
  }, []);

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.put("/notifications/read-all");
    } catch (error) {
      refresh();
    }
  }, [refresh]);

  const remove = useCallback(
    async (id) => {
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      try {
        await api.delete(`/notifications/${id}`);
      } catch (error) {
        refresh();
      }
    },
    [refresh]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, loading, refresh, markRead, markAllRead, remove }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
