import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Phone, Plus, ShieldCheck, Siren, Trash2, UserPlus } from "lucide-react";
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Trusted contacts */}
      <section className="glass-card p-5 sm:p-6" aria-labelledby="trusted-contacts-title">
        <h2 id="trusted-contacts-title" className="flex items-center gap-2 text-lg font-semibold text-white">
          <UserPlus className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          Trusted contacts
        </h2>
        <p className="mb-5 mt-1 text-sm text-slate-400">
          Up to {MAX_CONTACTS} people you can call or text in one tap from the SOS screen.
        </p>

        {contacts.length > 0 ? (
          <ul className="mb-5 space-y-2">
            {contacts.map((contact) => (
              <li
                key={contact.phone}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{contact.name}</p>
                  <p className="text-xs text-slate-400">
                    {contact.relation ? `${contact.relation} · ` : ""}+91 {contact.phone}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  className="h-10"
                  onClick={() => handleRemove(contact.phone)}
                  disabled={saving}
                  aria-label={`Remove ${contact.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-5 rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-300">
            No trusted contacts yet. Add a family member or friend below.
          </p>
        )}

        {contacts.length < MAX_CONTACTS ? (
          <form onSubmit={handleAdd} noValidate className="space-y-3">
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
                  className="input-field"
                  type="tel"
                  inputMode="numeric"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="10-digit number"
                />
              </div>
            </div>
            <div>
              <label htmlFor="contact-relation-input" className="field-label">
                Relation <span className="text-slate-400">(optional)</span>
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
            <Button type="submit" variant="brand" className="h-11" disabled={saving}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Add contact
            </Button>
          </form>
        ) : (
          <p className="text-sm text-slate-400">
            You've added the maximum of {MAX_CONTACTS} contacts. Remove one to add another.
          </p>
        )}
      </section>

      <div className="space-y-6">
        {/* SOS */}
        <section className="rounded-2xl border border-red-400/30 bg-red-500/10 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Siren className="h-5 w-5 text-red-300" aria-hidden="true" />
            Emergency SOS
          </h2>
          <p className="mb-4 mt-1 text-sm leading-relaxed text-red-100/90">
            Call 112, reach a trusted contact and alert the RideBridge safety team from one screen.
            The same button appears on every trip page.
          </p>
          <Button
            type="button"
            className="h-12 w-full border-0 bg-red-500 text-base font-bold text-white hover:bg-red-600"
            onClick={() => setSosOpen(true)}
          >
            <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
            Open SOS
          </Button>
        </section>

        {/* Tips */}
        <section className="glass-card p-5 sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            Before every ride
          </h2>
          <ul className="space-y-2.5">
            {tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400" aria-hidden="true" />
                {tip}
              </li>
            ))}
          </ul>
        </section>

        {alerts.length > 0 && (
          <section className="glass-card p-5 sm:p-6">
            <h2 className="mb-3 text-base font-semibold text-white">Your SOS alerts</h2>
            <ul className="space-y-2">
              {alerts.map((alert) => (
                <li key={alert._id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-slate-300">
                    {alert.ride ? `${alert.ride.from.split(",")[0]} → ${alert.ride.to.split(",")[0]}` : "No ride linked"}
                    <span className="text-slate-400"> · {timeAgo(alert.createdAt)}</span>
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
