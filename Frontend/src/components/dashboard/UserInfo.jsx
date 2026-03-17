import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const UserInfo = () => {
  const { user, updateUser, loading: userLoading } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    aadhar: "",
    mobile: "",
    license: "",
    vehicleType: "",
    seats: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        aadhar: user.aadhar || "",
        mobile: user.mobile || "",
        license: user.license || "",
        vehicleType: user.vehicleType || "",
        seats: user.seats || "",
      });
    }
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
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        aadhar: user.aadhar || "",
        mobile: user.mobile || "",
        license: user.license || "",
        vehicleType: user.vehicleType || "",
        seats: user.seats || "",
      });
    }
    setIsEditing(false);
  };

  if (userLoading || !user) {
    return (
      <div className="glass-card p-16 flex justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-white">Profile Information</h2>
        {!isEditing ? (
          <Button
            onClick={() => setIsEditing(true)}
            variant="ghost"
            size="sm"
            className="text-cyan-400 hover:bg-cyan-400/10 text-sm"
          >
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              onClick={handleCancel}
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-white text-sm"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              size="sm"
              className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 text-sm font-medium"
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              Save
            </Button>
          </div>
        )}
      </div>

      <form
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        onSubmit={handleSave}
      >
        <FieldInput
          label="Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          editable={isEditing}
        />
        <FieldInput
          label="Email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          editable={isEditing}
        />
        <FieldInput
          label="Aadhar"
          name="aadhar"
          value={formData.aadhar}
          editable={false}
          hint="Cannot be changed"
        />
        <FieldInput
          label="Mobile"
          name="mobile"
          value={formData.mobile}
          editable={false}
          hint="Cannot be changed"
        />

        {user.userType === "driver" && (
          <>
            <FieldInput
              label="License"
              name="license"
              value={formData.license}
              onChange={handleChange}
              editable={isEditing}
            />
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                Vehicle Type
              </label>
              <select
                name="vehicleType"
                value={formData.vehicleType || ""}
                onChange={isEditing ? handleChange : undefined}
                disabled={!isEditing}
                className={`input-field ${
                  !isEditing ? "opacity-60 cursor-not-allowed" : ""
                }`}
              >
                <option value="" disabled>Select...</option>
                {["car", "bike", "auto", "van", "suv", "other"].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <FieldInput
              label="Seats"
              name="seats"
              type="number"
              value={formData.seats}
              onChange={handleChange}
              editable={isEditing}
            />
          </>
        )}
      </form>
    </div>
  );
};

const FieldInput = ({ label, name, value, onChange, editable, type = "text", hint }) => (
  <div>
    <label className="block text-xs text-slate-400 mb-1.5 font-medium">{label}</label>
    <input
      name={name}
      type={type}
      value={value || ""}
      onChange={editable ? onChange : undefined}
      readOnly={!editable}
      className={`input-field ${!editable ? "opacity-60 cursor-not-allowed" : ""}`}
    />
    {hint && !editable && (
      <p className="text-[10px] text-slate-600 mt-1">{hint}</p>
    )}
  </div>
);

export default UserInfo;
