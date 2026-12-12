import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import AvatarUploader from "@/components/profile/AvatarUploader";

const vehicleTypes = ["car", "bike", "auto", "van", "suv", "other"];

const toForm = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  aadhar: user?.aadhar || "",
  mobile: user?.mobile || "",
  license: user?.license || "",
  vehicleType: user?.vehicleType || "",
  seats: user?.seats || "",
  bio: user?.bio || "",
});

// Show only the last four digits of an ID number when it is not being edited
const maskId = (value) => {
  const text = String(value || "");
  if (text.length <= 4) return text;
  return `${"•".repeat(text.length - 4)}${text.slice(-4)}`;
};

const UserInfo = () => {
  const { user, updateUser, loading: userLoading } = useAuth();

  const [formData, setFormData] = useState(toForm(null));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) setFormData(toForm(user));
  }, [user]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const success = await updateUser(formData);
    if (success) setIsEditing(false);
    setIsSaving(false);
  };

  const handleCancel = () => {
    setFormData(toForm(user));
    setIsEditing(false);
  };

  if (userLoading || !user) {
    return (
      <div className="flex justify-center p-16" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-hidden="true" />
        <span className="sr-only">Loading profile…</span>
      </div>
    );
  }

  const isDriver = user.userType === "driver";
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : null;

  return (
    <form className="max-w-3xl" onSubmit={handleSave}>
      {/* Identity summary */}
      <div className="flex flex-col gap-4 border-b border-ink pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0">
            <h2 className="section-title truncate">{user.name}</h2>
            <p className="text-sm text-soft">
              <span className="capitalize">{user.userType}</span>
              {memberSince ? `, member since ${memberSince}` : ""}
            </p>
          </div>
        </div>
        {!isEditing && (
          <Button type="button" onClick={() => setIsEditing(true)} variant="quiet" size="sm" className="h-10">
            Edit profile
          </Button>
        )}
      </div>

      <div className="space-y-8 pt-6">
        <section aria-labelledby="profile-photo-title">
          <h3 id="profile-photo-title" className="mb-3 text-base font-bold text-ink">
            Profile photo
          </h3>
          <AvatarUploader />
        </section>

        <fieldset>
          <legend className="mb-3 text-base font-bold text-ink">Personal details</legend>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldInput
              label="Full name"
              name="name"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              editable={isEditing}
              required
            />
            <FieldInput
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              editable={isEditing}
              required
            />
            <FieldInput
              label="Mobile"
              name="mobile"
              value={formData.mobile ? `+91 ${formData.mobile}` : ""}
              editable={false}
              hint="Your mobile number is your login and can't be changed here."
            />
            <FieldInput
              label="Aadhaar"
              name="aadhar"
              value={maskId(formData.aadhar)}
              editable={false}
              placeholder="Not provided"
              badge={
                user.aadhar ? (
                  user.aadharVerified ? (
                    <VerifiedBadge />
                  ) : (
                    <UnverifiedBadge />
                  )
                ) : null
              }
              hint={user.aadhar ? "Only the last four digits are shown." : "Added at sign-up; contact support to update it."}
            />
            <div className="md:col-span-2">
              <label htmlFor="profile-bio" className="field-label">
                About you
              </label>
              <textarea
                id="profile-bio"
                name="bio"
                rows={3}
                maxLength={200}
                value={formData.bio}
                onChange={isEditing ? handleChange : undefined}
                readOnly={!isEditing}
                placeholder={isEditing ? "e.g. I drive to Infocity every weekday and enjoy a quiet ride." : "Nothing added yet"}
                className="input-field resize-none"
                aria-describedby="profile-bio-hint"
              />
              <p id="profile-bio-hint" className="field-hint">
                Shown on your public profile so people know who they'll be travelling with.
                {isEditing ? ` ${formData.bio.length}/200` : ""}
              </p>
            </div>
          </div>
        </fieldset>

        {isDriver && (
          <fieldset>
            <legend className="mb-3 text-base font-bold text-ink">Driving and vehicle</legend>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FieldInput
                label="Driving licence number"
                name="license"
                value={isEditing ? formData.license : maskId(formData.license)}
                onChange={handleChange}
                editable={isEditing}
                placeholder="e.g. GJ0120190001234"
                badge={
                  user.license ? (
                    user.licenseVerified ? (
                      <VerifiedBadge />
                    ) : (
                      <UnverifiedBadge />
                    )
                  ) : null
                }
                hint={isEditing ? "2 letters followed by 13 digits. It is checked again when you save." : undefined}
              />
              <div>
                <label htmlFor="profile-vehicleType" className="field-label">
                  Vehicle type
                </label>
                <select
                  id="profile-vehicleType"
                  name="vehicleType"
                  value={formData.vehicleType || ""}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className="input-field"
                >
                  <option value="" disabled>
                    Select…
                  </option>
                  {vehicleTypes.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "suv" ? "SUV" : opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <FieldInput
                label="Passenger seats"
                name="seats"
                type="number"
                min="1"
                max="8"
                value={formData.seats}
                onChange={handleChange}
                editable={isEditing}
                hint={isEditing ? "Used as the default when you post a ride." : undefined}
              />
            </div>
          </fieldset>
        )}
      </div>

      {isEditing && (
        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row">
          <Button type="button" onClick={handleCancel} variant="quiet" disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="brand" className="px-6 sm:order-first" disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Save changes
          </Button>
        </div>
      )}
    </form>
  );
};

const UnverifiedBadge = () => (
  <span className="badge badge-amber">Not verified</span>
);

const FieldInput = ({ label, name, value, onChange, editable, type = "text", hint, badge, ...rest }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={`profile-${name}`} className="field-label !mb-0">
        {label}
      </label>
      {badge}
    </div>
    <input
      id={`profile-${name}`}
      name={name}
      type={editable ? type : "text"}
      value={value || ""}
      onChange={editable ? onChange : undefined}
      readOnly={!editable}
      aria-describedby={hint ? `profile-${name}-hint` : undefined}
      className="input-field"
      {...rest}
    />
    {hint && (
      <p id={`profile-${name}-hint`} className="field-hint">
        {hint}
      </p>
    )}
  </div>
);

export default UserInfo;
