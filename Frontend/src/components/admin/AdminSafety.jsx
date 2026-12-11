import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, MapPin, Phone, ShieldCheck, Siren } from "lucide-react";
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
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" aria-hidden="true" />
        <span className="sr-only">Loading alerts…</span>
      </div>
    );
  }

  if (error) {
    return (
      <p className="glass-card px-6 py-10 text-center text-slate-300" role="alert">
        We couldn't load the safety alerts. Refresh the page to try again.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
          openCount > 0 ? "border-red-400/30 bg-red-500/10" : "border-emerald-400/30 bg-emerald-400/10"
        }`}
        role="status"
      >
        {openCount > 0 ? (
          <Siren className="h-5 w-5 flex-shrink-0 text-red-300" aria-hidden="true" />
        ) : (
          <ShieldCheck className="h-5 w-5 flex-shrink-0 text-emerald-300" aria-hidden="true" />
        )}
        <p className="text-sm text-white">
          {openCount > 0
            ? `${openCount} open SOS ${openCount === 1 ? "alert needs" : "alerts need"} attention.`
            : "No open SOS alerts."}
        </p>
      </div>

      {alerts.length === 0 ? (
        <p className="glass-card px-6 py-12 text-center text-sm text-slate-400">
          No SOS alerts have been raised yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {alerts.map((alert) => {
            const isOpen = alert.status === "open";
            const hasLocation = alert.location?.lat !== undefined && alert.location?.lat !== null;
            return (
              <li key={alert._id} className={`glass-card p-5 ${isOpen ? "border-red-400/30" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-white">
                      {alert.user?.name || "Deleted user"}{" "}
                      <span className="text-sm font-normal capitalize text-slate-400">
                        · {alert.user?.userType || "member"}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Raised {timeAgo(alert.createdAt)} ·{" "}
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

                <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Contact</dt>
                    <dd className="mt-0.5">
                      {alert.user?.mobile ? (
                        <a href={`tel:+91${alert.user.mobile}`} className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          +91 {alert.user.mobile}
                        </a>
                      ) : (
                        <span className="text-slate-300">Unknown</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Location</dt>
                    <dd className="mt-0.5">
                      {hasLocation ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${alert.location.lat}&mlon=${alert.location.lng}#map=16/${alert.location.lat}/${alert.location.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {alert.location.lat.toFixed(5)}, {alert.location.lng.toFixed(5)}
                          {alert.location.accuracy ? ` (±${alert.location.accuracy} m)` : ""}
                        </a>
                      ) : (
                        <span className="text-slate-300">Not shared</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Ride</dt>
                    <dd className="mt-0.5 text-slate-200">
                      {alert.ride ? (
                        <>
                          {alert.ride.from} → {alert.ride.to}
                          <span className="block text-xs text-slate-400">
                            {formatRideDate(alert.ride.date)} · {formatRideTime(alert.ride.time)} · Driver:{" "}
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
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Trusted contacts</dt>
                    <dd className="mt-0.5 text-slate-200">
                      {alert.user?.emergencyContacts?.length > 0
                        ? alert.user.emergencyContacts.map((contact) => (
                            <span key={contact.phone} className="block">
                              {contact.name}
                              {contact.relation ? ` (${contact.relation})` : ""} · +91 {contact.phone}
                            </span>
                          ))
                        : "None saved"}
                    </dd>
                  </div>
                </dl>

                {alert.message && (
                  <p className="mt-3 rounded-lg bg-white/[0.04] p-3 text-sm text-slate-200">“{alert.message}”</p>
                )}

                {isOpen ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row">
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
                    <Button
                      variant="brand"
                      className="h-[46px]"
                      onClick={() => resolve(alert._id)}
                      disabled={resolving === alert._id}
                    >
                      {resolving === alert._id ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
                      )}
                      Mark resolved
                    </Button>
                  </div>
                ) : (
                  <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
                    Resolved {alert.resolvedAt ? timeAgo(alert.resolvedAt) : ""}
                    {alert.resolvedBy?.name ? ` by ${alert.resolvedBy.name}` : ""}
                    {alert.resolutionNote ? ` — ${alert.resolutionNote}` : ""}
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
