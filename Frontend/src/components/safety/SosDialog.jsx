import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Phone, Share2, Siren } from "lucide-react";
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
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-t-4 border-t-danger">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Siren className="h-5 w-5 text-danger" aria-hidden="true" />
            Emergency help
          </DialogTitle>
          <DialogDescription>If you are in immediate danger, call 112 first.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <Button asChild variant="destructive" className="h-14 w-full text-base font-bold">
            <a href="tel:112">
              <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
              Call 112
            </a>
          </Button>

          {/* Trusted contacts */}
          <section aria-labelledby="sos-contacts">
            <h3 id="sos-contacts" className="border-b border-ink pb-1.5 text-sm font-bold text-ink">
              Your trusted contacts
            </h3>
            {contacts.length === 0 ? (
              <p className="pt-2.5 text-[15px] leading-relaxed text-soft">
                You haven't added anyone yet.{" "}
                <Link to="/dashboard?tab=safety" onClick={() => onOpenChange(false)} className="text-link">
                  Add a trusted contact
                </Link>{" "}
                so you can reach them from here.
              </p>
            ) : (
              <ul className="rows">
                {contacts.map((contact) => (
                  <li key={`${contact.name}-${contact.phone}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-ink">{contact.name}</p>
                      <p className="tnum text-sm text-soft">
                        {contact.relation ? `${contact.relation}, ` : ""}+91 {contact.phone}
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 gap-2">
                      <Button asChild size="sm" variant="quiet" className="h-10">
                        <a href={`sms:+91${contact.phone}?body=${encodeURIComponent(message)}`} aria-label={`Text ${contact.name}`}>
                          Text
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="brand" className="h-10">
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
          <section aria-live="polite">
            <h3 className="border-b border-ink pb-1.5 text-sm font-bold text-ink">RideBridge safety team</h3>
            {sentAt ? (
              <div className="pt-2.5">
                <p className="tnum text-[15px] font-bold text-brand">
                  Alert sent at {sentAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-soft">
                  The RideBridge safety team has your name, number{ride ? ", ride details" : ""}
                  {location ? " and location" : ""}. Stay on a call with someone you trust if you can.
                </p>
                {!location && (
                  <p className="mt-1.5 text-sm font-medium text-warn">
                    Location wasn't shared. Allow location access to include it next time.
                  </p>
                )}
              </div>
            ) : (
              <>
                <p className="py-2.5 text-[15px] leading-relaxed text-soft">
                  Let the RideBridge safety team know. We'll log your details
                  {ride ? ", this ride" : ""} and your location if you allow it.
                </p>
                <Button type="button" variant="danger" onClick={alertTeam} disabled={sending} className="w-full">
                  {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                  {sending ? "Sending alert…" : "Alert the safety team"}
                </Button>
              </>
            )}
          </section>

          <Button type="button" variant="quiet" className="w-full" onClick={shareDetails}>
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Share my trip details
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SosDialog;
