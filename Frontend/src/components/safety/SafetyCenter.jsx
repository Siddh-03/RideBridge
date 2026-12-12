import React, { useEffect, useState } from "react";
import { Loader2, Phone, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import SosDialog from "@/components/safety/SosDialog";
import { timeAgo } from "@/lib/rideUtils";

const MAX_CONTACTS = 3;
const emptyContact = { name: "", phone: "", relation: "" };

const tips = [
  "Check the driver's name, vehicle and verified badge before you get in.",
  "Share your trip details with someone you trust when the ride starts.",
  "Keep plans and payment talk inside the RideBridge chat.",
  "If something feels wrong, end the ride somewhere public and use SOS.",
];

// Dashboard section for trusted contacts, the SOS button and past alerts
const SafetyCenter = () => {
  const { user, patchUser } = useAuth();
  const [contacts, setContacts] = useState(user?.emergencyContacts || []);
  const [draft, setDraft] = useState(emptyContact);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    setContacts(user?.emergencyContacts || []);
  }, [user?.emergencyContacts]);

  const loadAlerts = () => {
    api
      .get("/sos/mine")
      .then((res) => setAlerts(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  };

  useEffect(loadAlerts, []);

  const save = async (next, successTitle) => {
    setSaving(true);
    try {
      const res = await api.put("/users/emergency-contacts", { contacts: next });
      setContacts(res.data.emergencyContacts);
      patchUser({ emergencyContacts: res.data.emergencyContacts });
      toast({ title: successTitle });
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't save your contacts. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = draft.name.trim();
    const phone = draft.phone.replace(/\D/g, "");
    if (!name) return setError("Enter the contact's name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setError("Enter a valid 10-digit mobile number.");
    if (contacts.some((c) => c.phone === phone)) return setError("That number is already on your list.");
    setError("");
    const ok = await save(
      [...contacts.map(({ name: n, phone: p, relation: r }) => ({ name: n, phone: p, relation: r })), { name, phone, relation: draft.relation.trim() }],
      "Trusted contact added"
    );
    if (ok) setDraft(emptyContact);
  };

  const handleRemove = (phone) => {
    setError("");
    save(
      contacts
        .filter((c) => c.phone !== phone)
        .map(({ name, phone: p, relation }) => ({ name, phone: p, relation })),
      "Contact removed"
    );
  };

  return (
    <div className="grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[1.2fr_1fr]">
      {/* Trusted contacts */}
      <section aria-labelledby="trusted-contacts-title">
        <h2 id="trusted-contacts-title" className="section-title border-b border-ink pb-2">
          Trusted contacts
        </h2>
        <p className="mt-3 text-[15px] text-soft">
          Up to {MAX_CONTACTS} people you can call or text straight from the SOS screen.
        </p>

        {contacts.length > 0 ? (
          <ul className="rows mt-3 border-y border-line">
            {contacts.map((contact) => (
              <li key={contact.phone} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-ink">{contact.name}</p>
                  <p className="tnum text-sm text-soft">
                    {contact.relation ? `${contact.relation}, ` : ""}+91 {contact.phone}
                  </p>
                </div>
                <button
                  type="button"
                  className="text-sm font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger disabled:opacity-50"
                  onClick={() => handleRemove(contact.phone)}
                  disabled={saving}
                  aria-label={`Remove ${contact.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-line bg-surface px-4 py-3 text-[15px] text-soft">
            No trusted contacts yet. Add a family member or friend below.
          </p>
        )}

        {contacts.length < MAX_CONTACTS ? (
          <form onSubmit={handleAdd} noValidate className="mt-5 space-y-3">
            <h3 className="text-base font-bold text-ink">Add a contact</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name-input" className="field-label">
                  Name
                </label>
                <input
                  id="contact-name-input"
                  className="input-field"
                  value={draft.name}
                  maxLength={60}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Meera Shah"
                />
              </div>
              <div>
                <label htmlFor="contact-phone-input" className="field-label">
                  Mobile number
                </label>
                <input
                  id="contact-phone-input"
                  className="input-field tnum"
                  type="tel"
                  inputMode="numeric"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="10-digit number"
                />
              </div>
            </div>
            <div className="sm:max-w-[calc(50%-0.375rem)]">
              <label htmlFor="contact-relation-input" className="field-label">
                Relation <span className="font-normal text-soft">(optional)</span>
              </label>
              <input
                id="contact-relation-input"
                className="input-field"
                value={draft.relation}
                maxLength={30}
                onChange={(e) => setDraft({ ...draft, relation: e.target.value })}
                placeholder="e.g. Sister"
              />
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="brand" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Add contact
            </Button>
          </form>
        ) : (
          <p className="mt-4 text-[15px] text-soft">
            You've added the maximum of {MAX_CONTACTS} contacts. Remove one to add another.
          </p>
        )}
      </section>

      <div className="space-y-8">
        {/* SOS */}
        <section className="rounded-lg border border-danger/40 bg-danger-tint p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Siren className="h-5 w-5 text-danger" aria-hidden="true" />
            Emergency SOS
          </h2>
          <p className="mb-4 mt-1 text-[15px] leading-relaxed text-ink">
            Call 112, reach a trusted contact and alert the RideBridge safety team from one screen.
            The same button is on every trip page.
          </p>
          <Button type="button" variant="destructive" size="lg" className="w-full font-bold" onClick={() => setSosOpen(true)}>
            <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
            Open SOS
          </Button>
        </section>

        {/* Tips */}
        <section>
          <h2 className="section-title border-b border-ink pb-2">Before every ride</h2>
          <ol className="rows">
            {tips.map((tip, i) => (
              <li key={tip} className="flex gap-3 py-2.5 text-[15px] leading-relaxed text-soft">
                <span className="tnum font-bold text-ink">{i + 1}.</span>
                {tip}
              </li>
            ))}
          </ol>
        </section>

        {alerts.length > 0 && (
          <section>
            <h2 className="section-title border-b border-ink pb-2">Your SOS alerts</h2>
            <ul className="rows">
              {alerts.map((alert) => (
                <li key={alert._id} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                  <span className="min-w-0 truncate text-ink">
                    {alert.ride ? `${alert.ride.from.split(",")[0]} to ${alert.ride.to.split(",")[0]}` : "No ride linked"}
                    <span className="text-soft">, {timeAgo(alert.createdAt).toLowerCase()}</span>
                  </span>
                  <span className={`badge ${alert.status === "open" ? "badge-amber" : "badge-green"}`}>
                    {alert.status === "open" ? "Being reviewed" : "Resolved"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <SosDialog
        open={sosOpen}
        onOpenChange={(open) => {
          setSosOpen(open);
          if (!open) loadAlerts();
        }}
      />
    </div>
  );
};

export default SafetyCenter;
