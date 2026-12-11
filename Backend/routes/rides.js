// ridebridge-backend/routes/rides.js
const express = require("express");
const router = express.Router();
const {
  createRide,
  updateRide,
  searchRides,
  getRideById,
  getMyOfferedRides,
  getMyBookedRides,
  deleteRide,
  requestToBookRide,
  updateBookingStatus,
  estimateRideFare,
  updateRideStatus,
  getTripDetails,
} = require("../controllers/rideController");
const { protect } = require("../middleware/authMiddleware");

// @route   POST api/rides
// @desc    Create a new ride
// @access  Private (Driver only)
router.post("/", protect, createRide);

router.put("/:id", protect, updateRide); 

// @route   GET api/rides/search
// @desc    Search for available rides
// @access  Public
router.get("/search", searchRides);

// @route   GET api/rides/estimate
// @desc    Suggest a fair cost-sharing price for a trip
// @access  Public
router.get("/estimate", estimateRideFare);

// @route   GET api/rides/my-offered
// @desc    Get rides offered by the logged-in driver
// @access  Private
router.get("/my-offered", protect, getMyOfferedRides);

// @route   GET api/rides/my-booked
// @desc    Get rides booked by the logged-in rider
// @access  Private
router.get("/my-booked", protect, getMyBookedRides);

// @route   GET api/rides/:id/trip
// @desc    Trip page data for the driver or a rider
// @access  Private
router.get("/:id/trip", protect, getTripDetails);

// @route   PUT api/rides/:id/status
// @desc    Start, complete or cancel a ride
// @access  Private (Driver of the ride)
router.put("/:id/status", protect, updateRideStatus);

// @route   GET api/rides/:id
// @desc    Get a single ride by its ID
// @access  Public
router.get("/:id", getRideById);

// @route   DELETE api/rides/:id
// @desc    Delete a ride
// @access  Private (Driver only, owner of the ride)
router.delete("/:id", protect, deleteRide);

// --- Booking Routes ---

// @route   POST api/rides/:id/book
// @desc    Request to book a seat on a ride
// @access  Private (Rider only)
router.post("/:id/book", protect, requestToBookRide);

// @route   PUT api/rides/:rideId/bookings/:bookingId
// @desc    Update a booking status (confirm/cancel)
// @access  Private (Driver of the ride or the Rider who booked)
router.put("/:rideId/bookings/:bookingId", protect, updateBookingStatus);

module.exports = router;
