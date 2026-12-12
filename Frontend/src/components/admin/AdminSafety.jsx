import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { useSocket } from "@/contexts/SocketContext";
import { formatRideDate, formatRideTime, timeAgo } from "@/lib/rideUtils";

// SOS alerts raised by members, newest open alerts first
const AdminSafety = () => {
  const { socket } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [openCount, setOpenCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [resolving, setResolving] = useState(null);
  const [notes, setNotes] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/sos");
      setAlerts(res.data.alerts || []);
      setOpenCount(res.data.openCount || 0);
      setError(false);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // New alerts appear without a refresh
  useEffect(() => {
    if (!socket) return;
    socket.on("sosAlert", load);
    return () => socket.off("sosAlert", load);
  }, [socket, load]);

  const resolve = async (alertId) => {
    setResolving(alertId);
    try {
      await api.put(`/admin/sos/${alertId}/resolve`, { note: notes[alertId] || "" });
      toast({ title: "Alert resolved" });
      await load();
    } catch (err) {
      toast({
        title: "Could not resolve alert",
        description: err.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setResolving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-hidden="true" />
        <span className="sr-only">Loading alerts…</span>
      </div>
    );
  }

  if (error) {
    return (
      <p className="panel px-6 py-10 text-center text-soft" role="alert">
        We couldn't load the safety alerts. Refresh the page to try again.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <p
        className={`rounded-lg border px-4 py-3 text-[15px] font-semibold ${
          openCount > 0 ? "border-danger/40 bg-danger-tint text-danger-hover" : "border-line bg-surface text-ink"
        }`}
        role="status"
      >
        {openCount > 0
          ? `${openCount} open SOS ${openCount === 1 ? "alert needs" : "alerts need"} attention.`
          : "No open SOS alerts."}
      </p>

      {alerts.length === 0 ? (
        <p className="text-[15px] text-soft">No SOS alerts have been raised yet.</p>
      ) : (
        <ul className="space-y-4">
          {alerts.map((alert) => {
            const isOpen = alert.status === "open";
            const hasLocation = alert.location?.lat !== undefined && alert.location?.lat !== null;
            return (
              <li
                key={alert._id}
                className={`rounded-lg border bg-white p-4 sm:p-5 ${isOpen ? "border-danger border-l-4" : "border-line"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-ink">
                      {alert.user?.name || "Deleted user"}
                      <span className="font-normal capitalize text-soft">, {alert.user?.userType || "member"}</span>
                    </p>
                    <p className="tnum text-sm text-soft">
                      Raised {timeAgo(alert.createdAt).toLowerCase()},{" "}
                      {new Date(alert.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span className={`badge ${isOpen ? "badge-red" : "badge-green"}`}>
                    {isOpen ? "Open" : "Resolved"}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 border-t border-line pt-3 text-[15px] sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-soft">Contact</dt>
                    <dd className="tnum">
                      {alert.user?.mobile ? (
                        <a href={`tel:+91${alert.user.mobile}`} className="text-link">
                          +91 {alert.user.mobile}
                        </a>
                      ) : (
                        <span className="text-soft">Unknown</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-soft">Location</dt>
                    <dd className="tnum">
                      {hasLocation ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${alert.location.lat}&mlon=${alert.location.lng}#map=16/${alert.location.lat}/${alert.location.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-link"
                        >
                          {alert.location.lat.toFixed(5)}, {alert.location.lng.toFixed(5)}
                          {alert.location.accuracy ? ` (±${alert.location.accuracy} m)` : ""}
                        </a>
                      ) : (
                        <span className="text-soft">Not shared</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-soft">Ride</dt>
                    <dd className="text-ink">
                      {alert.ride ? (
                        <>
                          {alert.ride.from} to {alert.ride.to}
                          <span className="tnum block text-sm text-soft">
                            {formatRideDate(alert.ride.date)}, {formatRideTime(alert.ride.time)}. Driver:{" "}
                            {alert.ride.driver?.name || "unknown"}
                            {alert.ride.driver?.mobile ? ` (+91 ${alert.ride.driver.mobile})` : ""}
                          </span>
                        </>
                      ) : (
                        "No ride linked"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-soft">Trusted contacts</dt>
                    <dd className="tnum text-ink">
                      {alert.user?.emergencyContacts?.length > 0
                        ? alert.user.emergencyContacts.map((contact) => (
                            <span key={contact.phone} className="block">
                              {contact.name}
                              {contact.relation ? ` (${contact.relation})` : ""}, +91 {contact.phone}
                            </span>
                          ))
                        : "None saved"}
                    </dd>
                  </div>
                </dl>

                {alert.message && (
                  <p className="mt-3 border-l-2 border-ink pl-3 text-[15px] text-ink">“{alert.message}”</p>
                )}

                {isOpen ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row">
                    <label htmlFor={`note-${alert._id}`} className="sr-only">
                      Resolution note
                    </label>
                    <input
                      id={`note-${alert._id}`}
                      className="input-field flex-1"
                      placeholder="What was done? (optional)"
                      maxLength={500}
                      value={notes[alert._id] || ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [alert._id]: e.target.value }))}
                    />
                    <Button variant="brand" onClick={() => resolve(alert._id)} disabled={resolving === alert._id}>
                      {resolving === alert._id && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                      Mark resolved
                    </Button>
                  </div>
                ) : (
                  <p className="mt-3 border-t border-line pt-3 text-sm text-soft">
                    Resolved {alert.resolvedAt ? timeAgo(alert.resolvedAt).toLowerCase() : ""}
                    {alert.resolvedBy?.name ? ` by ${alert.resolvedBy.name}` : ""}
                    {alert.resolutionNote ? `. Note: ${alert.resolutionNote}` : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AdminSafety;
