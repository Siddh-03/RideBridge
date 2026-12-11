import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2, MapPin, MessageSquare, Phone, Share2, Siren } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatRideDate, formatRideTime } from "@/lib/rideUtils";

// Ask the browser for the current position, but never wait long for it
const getPosition = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), 6000);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timer);
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
    );
  });

export const buildTripMessage = ({ user, ride, driverName, location }) => {
  const lines = [`This is ${user?.name || "me"}. I need help.`];
  if (ride) {
    lines.push(
      `I'm on a RideBridge ride from ${ride.from} to ${ride.to} on ${formatRideDate(ride.date)} at ${formatRideTime(ride.time)}.`
    );
    if (driverName) lines.push(`Driver: ${driverName}${ride.vehicleType ? ` (${ride.vehicleType})` : ""}.`);
  }
  if (location) {
    lines.push(`My location: https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=16/${location.lat}/${location.lng}`);
  }
  return lines.join(" ");
};

/**
 * Emergency options: call 112, reach a trusted contact, share trip details
 * and alert the RideBridge safety team.
 */
const SosDialog = ({ open, onOpenChange, ride, driverName }) => {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [sentAt, setSentAt] = useState(null);
  const [location, setLocation] = useState(null);

  useEffect(() => {
    if (!open) {
      setSending(false);
      setSentAt(null);
      setLocation(null);
    }
  }, [open]);

  const contacts = user?.emergencyContacts || [];
  const message = buildTripMessage({ user, ride, driverName, location });

  const alertTeam = async () => {
    setSending(true);
    try {
      const position = await getPosition();
      if (position) setLocation(position);
      await api.post("/sos", {
        rideId: ride?._id,
        location: position || undefined,
      });
      setSentAt(new Date());
    } catch (error) {
      toast({
        title: "We couldn't send the alert",
        description: "Please call 112 or a trusted contact directly.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const shareDetails = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "I need help", text: message });
      } else {
        await navigator.clipboard.writeText(message);
        toast({ title: "Trip details copied", description: "Paste them into any message." });
      }
    } catch (error) {
      // Sharing was dismissed; nothing to do
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border-red-400/30 bg-[#140d12] text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-left text-xl text-white">
            <Siren className="h-5 w-5 text-red-400" aria-hidden="true" />
            Emergency help
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-slate-300">
            If you are in immediate danger, call 112 first.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button asChild className="h-14 w-full border-0 bg-red-500 text-base font-bold text-white hover:bg-red-600">
            <a href="tel:112">
              <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
              Call 112
            </a>
          </Button>

          {/* Trusted contacts */}
          <section aria-labelledby="sos-contacts">
            <h3 id="sos-contacts" className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              Your trusted contacts
            </h3>
            {contacts.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-300">
                You haven't added anyone yet.{" "}
                <Link
                  to="/dashboard?tab=safety"
                  onClick={() => onOpenChange(false)}
                  className="font-medium text-cyan-300 hover:text-cyan-200"
                >
                  Add a trusted contact
                </Link>{" "}
                so they are one tap away.
              </p>
            ) : (
              <ul className="space-y-2">
                {contacts.map((contact) => (
                  <li
                    key={`${contact.name}-${contact.phone}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{contact.name}</p>
                      <p className="text-xs text-slate-400">
                        {contact.relation ? `${contact.relation} · ` : ""}+91 {contact.phone}
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 gap-2">
                      <Button asChild size="sm" variant="quiet" className="h-10">
                        <a href={`sms:+91${contact.phone}?body=${encodeURIComponent(message)}`} aria-label={`Text ${contact.name}`}>
                          <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="soft" className="h-10">
                        <a href={`tel:+91${contact.phone}`}>
                          <Phone className="mr-1.5 h-4 w-4" aria-hidden="true" />
                          Call
                        </a>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Safety team */}
          <section className="rounded-xl border border-white/10 bg-white/[0.04] p-4" aria-live="polite">
            {sentAt ? (
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Alert sent at {sentAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    The RideBridge safety team has your name, number{ride ? ", ride details" : ""}
                    {location ? " and location" : ""}. Stay on a call with someone you trust if you can.
                  </p>
                  {!location && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-200">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      Location wasn't shared. Allow location access to include it next time.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <p className="mb-3 text-sm text-slate-200">
                  Let the RideBridge safety team know. We'll log your details
                  {ride ? ", this ride" : ""} and your location if you allow it.
                </p>
                <Button
                  type="button"
                  onClick={alertTeam}
                  disabled={sending}
                  className="h-11 w-full border border-red-400/40 bg-red-500/15 font-semibold text-red-100 hover:bg-red-500/25"
                >
                  {sending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Siren className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {sending ? "Sending alert…" : "Alert the safety team"}
                </Button>
              </>
            )}
          </section>

          <Button type="button" variant="quiet" className="h-11 w-full" onClick={shareDetails}>
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Share my trip details
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SosDialog;
