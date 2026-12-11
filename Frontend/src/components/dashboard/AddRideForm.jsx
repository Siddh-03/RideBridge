import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { Loader2, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import FareEstimator from "@/components/rides/FareEstimator";
import { toDateInputValue, todayInputValue } from "@/lib/rideUtils";

const vehicleTypes = ["car", "bike", "auto", "van", "suv", "other"];

const AddRideForm = ({ onAddRide, onUpdateRide, onCancel, existingRide }) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const isEditMode = Boolean(existingRide);
  // Coordinates of places picked from the suggestions, reused by the fare estimator
  const [coords, setCoords] = useState({ from: null, to: null });
  const [distanceKm, setDistanceKm] = useState(existingRide?.distanceKm || undefined);

  const [ride, setRide] = useState(() =>
    existingRide
      ? {
          from: existingRide.from || "",
          to: existingRide.to || "",
          date: toDateInputValue(existingRide.date),
          time: existingRide.time || "",
          frequency: existingRide.frequency || "occasional",
          price: existingRide.price ?? "",
          availableSeats: existingRide.availableSeats ?? "",
          vehicleType: existingRide.vehicleType || "car",
        }
      : {
          from: "",
          to: "",
          date: "",
          time: "",
          frequency: "occasional",
          price: "",
          // Start from the vehicle saved on the driver's profile
          availableSeats: user?.seats ? Math.min(Number(user.seats), 8) : "",
          vehicleType: user?.vehicleType || "car",
        }
  );

  if (!user || user.userType !== "driver") return null;

  const setField = (name, value) => {
    setRide((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleInputChange = (e) => setField(e.target.name, e.target.value);

  const validate = () => {
    const next = {};
    if (!ride.from.trim()) next.from = "Tell riders where you start.";
    if (!ride.to.trim()) next.to = "Tell riders where you're going.";
    if (ride.from.trim() && ride.from.trim().toLowerCase() === ride.to.trim().toLowerCase()) {
      next.to = "Start and destination can't be the same.";
    }
    if (!ride.date) next.date = "Pick a date.";
    if (!ride.time) next.time = "Pick a time.";
    if (ride.price === "" || Number(ride.price) < 0) next.price = "Enter the cost per seat.";
    const seats = Number(ride.availableSeats);
    const minSeats = isEditMode ? 0 : 1;
    if (ride.availableSeats === "" || !Number.isInteger(seats) || seats < minSeats || seats > 8) {
      next.availableSeats = `Choose ${minSeats} to 8 seats.`;
    }

    const scheduleChanged =
      !isEditMode ||
      ride.date !== toDateInputValue(existingRide.date) ||
      ride.time !== existingRide.time;
    if (!next.date && !next.time && scheduleChanged) {
      const rideDateTime = new Date(`${ride.date}T${ride.time}`);
      if (rideDateTime <= new Date(Date.now() + 60 * 60 * 1000)) {
        next.time = "Rides must start at least 1 hour from now.";
      }
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({ title: "Please check the highlighted fields", variant: "destructive" });
      return;
    }

    const payload = { ...ride, from: ride.from.trim(), to: ride.to.trim(), distanceKm };
    setIsLoading(true);
    try {
      if (isEditMode) {
        const success = await onUpdateRide(existingRide._id, payload);
        if (success) onCancel();
      } else {
        const response = await api.post("/rides", payload);
        onAddRide(response.data);
        toast({ title: "Ride posted", description: "Your ride is now visible to riders." });
        onCancel();
      }
    } catch (error) {
      toast({
        title: "Could not post ride",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldError = (name) =>
    errors[name] ? (
      <p id={`ride-${name}-error`} className="field-error" role="alert">
        {errors[name]}
      </p>
    ) : null;

  const describe = (name) => ({
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `ride-${name}-error` : undefined,
  });

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      onSubmit={handleSubmit}
      noValidate
      className="glass-card overflow-hidden"
      aria-label={isEditMode ? "Edit ride" : "Post a new ride"}
    >
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-white">
              {isEditMode ? "Edit ride" : "Post a new ride"}
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              {isEditMode
                ? "Riders who already requested this ride will see the new details."
                : "Share the trip you're already making. Riders will request a seat and you decide who joins."}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close form"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="ride-from" className="field-label">
              Leaving from
            </label>
            <LocationAutocomplete
              id="ride-from"
              value={ride.from}
              onChange={(val) => {
                setField("from", val);
                setCoords((prev) => ({ ...prev, from: null }));
                setDistanceKm(undefined);
              }}
              onSelectPlace={(place) => setCoords((prev) => ({ ...prev, from: place.coords }))}
              placeholder="Starting point"
            />
            {fieldError("from")}
          </div>
          <div>
            <label htmlFor="ride-to" className="field-label">
              Going to
            </label>
            <LocationAutocomplete
              id="ride-to"
              value={ride.to}
              onChange={(val) => {
                setField("to", val);
                setCoords((prev) => ({ ...prev, to: null }));
                setDistanceKm(undefined);
              }}
              onSelectPlace={(place) => setCoords((prev) => ({ ...prev, to: place.coords }))}
              placeholder="Destination"
              iconColor="text-teal-400"
            />
            {fieldError("to")}
          </div>
          <div>
            <label htmlFor="ride-date" className="field-label">
              Date
            </label>
            <input
              id="ride-date"
              type="date"
              name="date"
              min={todayInputValue()}
              value={ride.date}
              onChange={handleInputChange}
              className="input-field"
              {...describe("date")}
            />
            {fieldError("date")}
          </div>
          <div>
            <label htmlFor="ride-time" className="field-label">
              Departure time
            </label>
            <input
              id="ride-time"
              type="time"
              name="time"
              value={ride.time}
              onChange={handleInputChange}
              className="input-field"
              {...describe("time")}
            />
            {fieldError("time")}
          </div>
          <div>
            <label htmlFor="ride-price" className="field-label">
              Cost per seat
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" aria-hidden="true">
                ₹
              </span>
              <input
                id="ride-price"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                name="price"
                placeholder="0"
                value={ride.price}
                onChange={handleInputChange}
                className="input-field pl-10"
                {...describe("price")}
              />
            </div>
            {fieldError("price") || (
              <p className="field-hint">Share the real cost of the trip — fuel and tolls split fairly.</p>
            )}
          </div>
          <div>
            <label htmlFor="ride-seats" className="field-label">
              Seats available
            </label>
            <select
              id="ride-seats"
              name="availableSeats"
              value={ride.availableSeats}
              onChange={handleInputChange}
              className="input-field"
              {...describe("availableSeats")}
            >
              <option value="" disabled>
                Select seats
              </option>
              {(isEditMode ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8]).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "0 (full)" : n}
                </option>
              ))}
            </select>
            {fieldError("availableSeats")}
          </div>
          <div>
            <label htmlFor="ride-frequency" className="field-label">
              How often
            </label>
            <select
              id="ride-frequency"
              name="frequency"
              value={ride.frequency}
              onChange={handleInputChange}
              className="input-field"
            >
              <option value="occasional">One-off trip</option>
              <option value="daily">Daily commute</option>
            </select>
          </div>
          <div>
            <label htmlFor="ride-vehicle" className="field-label">
              Vehicle
            </label>
            <select
              id="ride-vehicle"
              name="vehicleType"
              value={ride.vehicleType}
              onChange={handleInputChange}
              className="input-field"
            >
              {vehicleTypes.map((type) => (
                <option key={type} value={type}>
                  {type === "suv" ? "SUV" : type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <FareEstimator
              idPrefix="ride-fare"
              from={ride.from}
              to={ride.to}
              fromCoords={coords.from}
              toCoords={coords.to}
              vehicleType={ride.vehicleType}
              seats={ride.availableSeats || 1}
              onEstimate={(estimate) => setDistanceKm(estimate.distanceKm)}
              onUse={(price, distance) => {
                setField("price", price);
                setDistanceKm(distance);
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-white/10 bg-white/[0.02] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <Button type="button" onClick={onCancel} variant="quiet" className="h-11" disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" variant="brand" className="h-11 px-6" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {isEditMode ? "Save changes" : "Post ride"}
        </Button>
      </div>
    </motion.form>
  );
};

export default AddRideForm;
