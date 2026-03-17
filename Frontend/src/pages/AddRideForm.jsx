// src/components/dashboard/AddRideForm.jsx

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api"; // Import the API instance
import { Loader2 } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const AddRideForm = ({ onRideAdded, onCancel }) => {
  const [newRide, setNewRide] = useState({
    from: "",
    to: "",
    date: "",
    time: "",
    frequency: "occasional",
    price: "",
    availableSeats: "",
    vehicleType: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewRide((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddRide = async () => {
    const { from, to, date, time, price, availableSeats } = newRide;
    if (!from || !to || !date || !time || !price || !availableSeats) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Send POST request to the backend API
      const response = await api.post("/rides", newRide);

      toast({
        title: "Ride Added!",
        description: "Your ride has been posted successfully.",
      });

      onRideAdded(response.data); // Pass the new ride data back up to the Dashboard
      onCancel(); // Close the form
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to add ride.";
      toast({
        title: "Error Adding Ride",
        description: errorMessage,
        variant: "destructive",
      });
      console.error("Add ride error:", error.response?.data || error);
    } finally {
      setIsLoading(false);
    }
  };

  const capitalize = (str) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-white/10 backdrop-blur-md p-6 rounded-xl border border-white/20 shadow-md space-y-6"
    >
      <h3 className="text-2xl font-semibold text-white">Add New Ride</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          name="from"
          placeholder="From Location"
          value={newRide.from}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
        <input
          name="to"
          placeholder="To Location"
          value={newRide.to}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
        <input
          type="date"
          name="date"
          value={newRide.date}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
        <input
          type="time"
          name="time"
          value={newRide.time}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
        <input
          type="number"
          name="price"
          placeholder="Price per seat"
          value={newRide.price}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
        <input
          type="number"
          name="availableSeats"
          placeholder="Available Seats"
          value={newRide.availableSeats}
          onChange={handleInputChange}
          className="bg-white/10 text-white placeholder-gray-400 p-3 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 w-full"
        />
      </div>

      <div className="flex justify-end gap-4 pt-4">
        <Button
          onClick={onCancel}
          variant="ghost"
          className="text-white hover:bg-white/20"
        >
          Cancel
        </Button>
        <Button
          onClick={handleAddRide}
          className="bg-cyan-600 hover:bg-cyan-700 text-white flex items-center"
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isLoading ? "Adding..." : "Add Ride"}
        </Button>
      </div>
    </motion.div>
  );
};

export default AddRideForm;
