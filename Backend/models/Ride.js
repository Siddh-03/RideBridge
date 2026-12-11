const mongoose = require("mongoose");

// Sub-schema for bookings within a ride
const BookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  seatsBooked: {
    type: Number,
    required: true,
    default: 1,
  },
  status: {
    type: String,
    enum: ["requested", "confirmed", "cancelled"],
    default: "requested",
  },
  bookedAt: {
    type: Date,
    default: Date.now,
  },
});

const RideSchema = new mongoose.Schema({
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  from: {
    type: String,
    required: true,
    trim: true,
  },
  to: {
    type: String,
    required: true,
    trim: true,
  },
  date: {
    type: Date,
    required: true,
  },
  time: {
    type: String, // Storing as HH:MM string
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  availableSeats: {
    type: Number,
    required: true,
  },
  vehicleType: {
    type: String,
  },
  frequency: {
    type: String,
    enum: ["occasional", "daily"],
    default: "occasional",
  },
  status: {
    type: String,
    enum: ["upcoming", "ongoing", "completed", "cancelled"],
    default: "upcoming",
  },
  // Road distance estimate in km, saved when the fare estimator was used
  distanceKm: {
    type: Number,
    min: 0,
  },
  startedAt: Date,
  completedAt: Date,
  cancelledAt: Date,
  bookings: [BookingSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Ride", RideSchema);
