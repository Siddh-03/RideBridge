const express = require("express");
const router = express.Router();
const {
  requestBooking,
  confirmBooking,
  cancelBooking,
  getDriverBookings,
  getRiderBookings,
  getBookingStatus,
} = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");

// @route   POST /api/bookings
router.post("/", protect, requestBooking);

// @route   GET /api/bookings/driver
router.get("/driver", protect, getDriverBookings);

// @route   GET /api/bookings/rider
router.get("/rider", protect, getRiderBookings);

// @route   GET /api/bookings/status/:rideId
router.get("/status/:rideId", protect, getBookingStatus);

// @route   PUT /api/bookings/:id/confirm
router.put("/:id/confirm", protect, confirmBooking);

// @route   PUT /api/bookings/:id/cancel
router.put("/:id/cancel", protect, cancelBooking);

module.exports = router;
