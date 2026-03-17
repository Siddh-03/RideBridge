import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";

const AddRideForm = ({ onAddRide, onUpdateRide, onCancel, existingRide }) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const isEditMode = !!existingRide;

  const [newRide, setNewRide] = useState({
    from: "",
    to: "",
    date: "",
    time: "",
    frequency: "occasional",
    price: "",
    availableSeats: "",
    vehicleType: "car",
  });

  useEffect(() => {
    if (isEditMode && existingRide) {
      setNewRide({
        from: existingRide.from || "",
        to: existingRide.to || "",
        date: new Date(existingRide.date).toISOString().split("T")[0],
        time: existingRide.time || "",
        frequency: existingRide.frequency || "occasional",
        price: existingRide.price || "",
        availableSeats: existingRide.availableSeats || "",
        vehicleType: existingRide.vehicleType || "car",
      });
    }
  }, [existingRide, isEditMode]);

  if (!user || user.userType !== "driver") return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewRide((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    const { from, to, date, time, price, availableSeats } = newRide;

    if (!from || !to || !date || !time || !price || !availableSeats) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }

    const rideDateTime = new Date(`${date}T${time}`);
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

    if (rideDateTime <= oneHourFromNow && !isEditMode) {
      toast({
        title: "Invalid Time",
        description: "Ride time must be at least 1 hour in the future.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    if (isEditMode) {
      try {
        const success = await onUpdateRide(existingRide._id, newRide);
        if (success) onCancel();
      } catch (error) {
        toast({
          title: "Error Updating Ride",
          description: error.response?.data?.message || "Could not update ride.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const response = await api.post("/rides", newRide);
      onAddRide(response.data);
      toast({ title: "Ride posted!", description: "Your ride is now visible to riders." });
      onCancel();
    } catch (error) {
      toast({
        title: "Error Adding Ride",
        description: error.response?.data?.message || "Failed to add ride.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="glass-card p-6 space-y-5 overflow-hidden"
    >
      <h3 className="text-lg font-semibold text-white">
        {isEditMode ? "Update Ride" : "Post a New Ride"}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">From</label>
          <LocationAutocomplete
            value={newRide.from}
            onChange={(val) => setNewRide((prev) => ({ ...prev, from: val }))}
            placeholder="Starting location"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">To</label>
          <LocationAutocomplete
            value={newRide.to}
            onChange={(val) => setNewRide((prev) => ({ ...prev, to: val }))}
            placeholder="Destination"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Date</label>
          <input
            type="date"
            name="date"
            value={newRide.date}
            onChange={handleInputChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Time</label>
          <input
            type="time"
            name="time"
            value={newRide.time}
            onChange={handleInputChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Price (₹)</label>
          <input
            type="number"
            name="price"
            placeholder="Cost per seat"
            value={newRide.price}
            onChange={handleInputChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Available Seats</label>
          <input
            type="number"
            name="availableSeats"
            placeholder="Number of seats"
            value={newRide.availableSeats}
            onChange={handleInputChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Frequency</label>
          <select
            name="frequency"
            value={newRide.frequency}
            onChange={handleInputChange}
            className="input-field"
          >
            <option value="occasional">Occasional</option>
            <option value="daily">Daily</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5 font-medium">Vehicle Type</label>
          <select
            name="vehicleType"
            value={newRide.vehicleType}
            onChange={handleInputChange}
            className="input-field"
          >
            <option value="car">Car</option>
            <option value="bike">Bike</option>
            <option value="auto">Auto</option>
            <option value="van">Van</option>
            <option value="suv">SUV</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button
          onClick={onCancel}
          variant="ghost"
          className="text-slate-400 hover:text-white"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold"
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isEditMode ? "Update Ride" : "Post Ride"}
        </Button>
      </div>
    </motion.div>
  );
};

export default AddRideForm;
