// ridebridge-backend/controllers/rideController.js

const Ride = require("../models/Ride");
const User = require("../models/User");
const mongoose = require("mongoose");

/**
 * @desc    Create a new ride
 * @route   POST /api/rides
 * @access  Private (Driver only)
 */
// MODIFIED VERSION of createRide
const createRide = async (req, res) => {
  const {
    from,
    to,
    date,
    time,
    price,
    availableSeats,
    frequency,
    vehicleType,
  } = req.body;

  // --- Robust validation ---
  if (!from || !to || !date || !time || !price || !availableSeats) {
    return res
      .status(400)
      .json({ message: "Please fill out all required fields." });
  }

  // --- NEW TIME VALIDATION ---
  try {
    const rideDateTime = new Date(`${date}T${time}`);
    // Get time 1 hour from now
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

    if (rideDateTime <= oneHourFromNow) {
      return res
        .status(400)
        .json({ message: "Ride time must be at least 1 hour in the future." });
    }
    // --- END NEW TIME VALIDATION ---

    if (req.user.userType !== "driver") {
      return res
        .status(403)
        .json({ message: "Only drivers can create rides." });
    }

    const rideData = {
      // ... (rest of your rideData object is correct)
      driver: req.user._id,
      from,
      to,
      date,
      time,
      price: Number(price),
      availableSeats: Number(availableSeats),
      frequency,
      vehicleType: vehicleType
        ? String(vehicleType).toLowerCase()
        : req.user.vehicleType,
    };

    const ride = new Ride(rideData);
    const createdRide = await ride.save();
    res.status(201).json(createdRide);
  } catch (error) {
    // ... (rest of your catch block is correct)
    if (error.name === "ValidationError") {
      console.error("Ride Validation Error:", error.errors);
      const messages = Object.values(error.errors).map((val) => val.message);
      return res
        .status(400)
        .json({ message: `Validation Error: ${messages.join(", ")}` });
    }
    console.error("Create Ride Error:", error);
    res.status(500).json({ message: "Server error creating ride" });
  }
};

/**
 * @desc    Search for available rides
 * @route   GET /api/rides/search
 * @access  Public
 */
const searchRides = async (req, res) => {
  try {
    const { from, to, date, seats, time, rideType, gender, vehicleType } =
      req.query;
    let query = {};

    // Use a "starts with" regex for better performance and accuracy
    if (from) query.from = { $regex: "^" + from, $options: "i" };
    if (to) query.to = { $regex: "^" + to, $options: "i" };
    if (seats) query.availableSeats = { $gte: Number(seats) };
    if (time) query.time = { $gte: time };
    if (rideType && rideType !== "any") query.frequency = rideType;

    const now = new Date();
    // Get the start of today, respecting local timezone
    const today = new Date(new Date().setHours(0, 0, 0, 0));
    const currentTime = now.toTimeString().slice(0, 5); // "HH:MM"

    if (date) {
      const searchDate = new Date(date); // This creates a Date object at 00:00 UTC
      // We must compare apples to apples, so set it to 00:00 in the local timezone
      const searchDateMidnight = new Date(
        searchDate.valueOf() + searchDate.getTimezoneOffset() * 60 * 1000
      );

      const nextDay = new Date(searchDateMidnight);
      nextDay.setDate(searchDateMidnight.getDate() + 1);

      // Always set the date range first
      query.date = { $gte: searchDateMidnight, $lt: nextDay };

      if (searchDateMidnight.getTime() < today.getTime()) {
        // User is searching for a past date
        // Add a condition that's impossible to meet
        query.status = "this-will-not-exist";
      } else if (searchDateMidnight.getTime() === today.getTime()) {
        // User is searching for today, so we must also filter by time
        query.time = { $gte: currentTime };
      }
      // If it's a future date, the date-only filter is fine
    } else {
      // No date specified: Get all rides from this moment on
      query.$or = [
        { date: { $gt: today } }, // All rides on future dates
        { date: today, time: { $gte: currentTime } }, // Rides today, but in the future
      ];
    }

    // Date filtering is already handled above

    let rides = await Ride.find(query).populate(
      "driver",
      "name rating gender vehicleType"
    );

    // --- Client-side filtering for gender and vehicleType ---
    if (gender && gender !== "any") {
      rides = rides.filter((ride) => ride.driver.gender === gender);
    }
    if (vehicleType && vehicleType !== "any") {
      rides = rides.filter((ride) => ride.vehicleType === vehicleType);
    }

    res.json(rides);
  } catch (error) {
    console.error("Search Rides Error:", error);
    res.status(500).json({ message: "Server error searching for rides" });
  }
};

/**
 * @desc    Get a single ride by ID
 * @route   GET /api/rides/:id
 * @access  Public
 */
const getRideById = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id).populate(
      "driver",
      "name rating vehicleType"
    );

    if (ride) res.json(ride);
    else res.status(404).json({ message: "Ride not found" });
  } catch (error) {
    console.error("Get Ride By ID Error:", error);
    res.status(500).json({ message: "Server error fetching ride" });
  }
};

/**
 * @desc    Get rides offered by the logged-in driver
 * @route   GET /api/rides/my-offered
 * @access  Private
 */
const getMyOfferedRides = async (req, res) => {
  try {
    const rides = await Ride.find({ driver: req.user._id }).sort({ date: -1 });
    res.json(rides);
  } catch (error) {
    console.error("Error fetching offered rides:", error);
    res.status(500).json({ message: "Server error fetching offered rides" });
  }
};

/**
 * @desc    Get rides booked by the logged-in rider
 * @route   GET /api/rides/my-booked
 * @access  Private
 */
const getMyBookedRides = async (req, res) => {
  try {
    const rides = await Ride.find({ "bookings.userId": req.user._id })
      .populate("driver", "name rating vehicleType")
      .sort({ date: -1 });
    res.json(rides);
  } catch (error) {
    console.error("Error fetching booked rides:", error);
    res.status(500).json({ message: "Server error fetching booked rides" });
  }
};

// ... (keep all existing functions like createRide, searchRides, etc.)

/**
 * @desc    Update a ride
 * @route   PUT /api/rides/:id
 * @access  Private (Driver only)
 */
const updateRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }

    // Check if the logged-in user is the driver
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res
        .status(401)
        .json({ message: "User not authorized to update this ride" });
    }

    const { date, time } = req.body;

    // --- Time Validation ---
    // Check if the new date/time is at least 1 hour in the future
    if (date && time) {
      const rideDateTime = new Date(`${date}T${time}`);
      const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

      if (rideDateTime <= oneHourFromNow) {
        return res
          .status(400)
          .json({ message: "Ride time must be at least 1 hour in the future" });
      }
    }

    // Update the ride
    const updatedRide = await Ride.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // 'new: true' returns the modified doc
    );

    res.json(updatedRide);
  } catch (error) {
    console.error("Update Ride Error:", error);
    res.status(500).json({ message: "Server error updating ride" });
  }
};

/**
 * @desc    Delete a ride
 * @route   DELETE /api/rides/:id
 * @access  Private
 */
const deleteRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res
        .status(401)
        .json({ message: "User not authorized to delete this ride" });
    }

    await Ride.deleteOne({ _id: req.params.id });
    res.json({ message: "Ride removed successfully" });
  } catch (error) {
    console.error("Error deleting ride:", error);
    res.status(500).json({ message: "Server error deleting ride" });
  }
};

/**
 * @desc    Request to book a seat on a ride
 * @route   POST /api/rides/:id/book
 * @access  Private
 */
const requestToBookRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }

    // Prevent driver from booking their own ride
    if (ride.driver.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot book your own ride" });
    }

    // Check duplicate booking
    const alreadyBooked = ride.bookings.find(
      (booking) => booking.userId.toString() === req.user._id.toString()
    );
    if (alreadyBooked) {
      return res
        .status(400)
        .json({ message: "You have already sent a request for this ride" });
    }

    if (ride.availableSeats <= 0) {
      return res
        .status(400)
        .json({ message: "No available seats on this ride" });
    }

    const booking = {
      userId: req.user._id,
      seatsBooked: 1,
      status: "requested",
    };

    ride.bookings.push(booking);
    await ride.save();

    res.status(201).json({ message: "Booking request sent successfully" });
  } catch (error) {
    console.error("Error booking ride:", error);
    res
      .status(500)
      .json({ message: "Server error processing booking request" });
  }
};

/**
 * @desc    Update booking status (confirm or cancel)
 * @route   PUT /api/rides/:rideId/bookings/:bookingId
 * @access  Private
 */
const updateBookingStatus = async (req, res) => {
  const { rideId, bookingId } = req.params;
  const { status } = req.body; // 'confirmed' or 'cancelled'

  try {
    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }

    const booking = ride.bookings.id(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isRider = booking.userId.toString() === req.user._id.toString();

    if (!isDriver && !isRider) {
      return res
        .status(401)
        .json({ message: "Not authorized to update this booking" });
    }

    if (status === "confirmed" && isDriver) {
      if (ride.availableSeats < booking.seatsBooked) {
        return res
          .status(400)
          .json({ message: "Not enough seats available to confirm" });
      }
      if (booking.status !== "requested") {
        return res
          .status(400)
          .json({ message: "Booking is not in a requested state" });
      }
      booking.status = "confirmed";
      ride.availableSeats -= booking.seatsBooked;
    } else if (status === "cancelled") {
      if (booking.status === "confirmed") {
        ride.availableSeats += booking.seatsBooked;
      }
      booking.status = "cancelled";
    } else {
      return res
        .status(400)
        .json({ message: "Invalid status or insufficient permissions" });
    }

    await ride.save();
    res.json(ride);
  } catch (error) {
    console.error("Update Booking Error:", error);
    res.status(500).json({ message: "Server error updating booking" });
  }
};

module.exports = {
  createRide,
  updateRide,
  searchRides,
  getRideById,
  getMyOfferedRides,
  getMyBookedRides,
  deleteRide,
  requestToBookRide,
  updateBookingStatus,
};
