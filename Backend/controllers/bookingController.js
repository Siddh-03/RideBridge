const Booking = require("../models/Booking");
const Ride = require("../models/Ride");
const { createNotification } = require("./notificationController");

// @desc    Request a booking (rider → driver)
// @route   POST /api/bookings
// @access  Private (rider)
const requestBooking = async (req, res) => {
  const { rideId } = req.body;

  try {
    const ride = await Ride.findById(rideId).populate("driver", "name");
    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }

    if (ride.driver._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You can't book your own ride" });
    }

    if (ride.availableSeats <= 0) {
      return res.status(400).json({ message: "No seats available" });
    }

    // Check for existing booking
    const existing = await Booking.findOne({
      rider: req.user._id,
      ride: rideId,
    });
    if (existing) {
      return res.status(400).json({ message: "You already requested this ride" });
    }

    const defaultMsg = `Hi ${ride.driver.name}, I'd like to book a seat on your ride from ${ride.from} to ${ride.to}. Looking forward to sharing the ride!`;

    const booking = await Booking.create({
      ride: rideId,
      rider: req.user._id,
      driver: ride.driver._id,
      status: "pending",
      message: defaultMsg,
    });

    // Notify driver
    await createNotification({
      userId: ride.driver._id,
      type: "booking_requested",
      title: "New Ride Request",
      message: `${req.user.name} has requested a seat on your ride from ${ride.from} to ${ride.to}.`,
      rideId: rideId,
    });

    const populated = await Booking.findById(booking._id)
      .populate("rider", "name mobile email")
      .populate("ride", "from to date time");

    res.status(201).json(populated);
  } catch (error) {
    console.error("Request Booking Error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "You already requested this ride" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Confirm a booking (driver)
// @route   PUT /api/bookings/:id/confirm
// @access  Private (driver)
const confirmBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("ride", "from to date time availableSeats")
      .populate("rider", "name");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (booking.status !== "pending") {
      return res.status(400).json({ message: `Booking is already ${booking.status}` });
    }

    // Reduce available seats
    await Ride.findByIdAndUpdate(booking.ride._id, {
      $inc: { availableSeats: -1 },
    });

    booking.status = "confirmed";
    await booking.save();

    // Notify rider
    await createNotification({
      userId: booking.rider._id,
      type: "booking_confirmed",
      title: "Booking Confirmed! 🎉",
      message: `Your ride request from ${booking.ride.from} to ${booking.ride.to} has been confirmed. You can now chat with the driver!`,
      rideId: booking.ride._id,
    });

    res.json(booking);
  } catch (error) {
    console.error("Confirm Booking Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Cancel/Reject a booking (driver rejects OR rider cancels)
// @route   PUT /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("ride", "from to date time")
      .populate("rider", "name")
      .populate("driver", "name");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const isDriver = booking.driver._id.toString() === req.user._id.toString();
    const isRider = booking.rider._id.toString() === req.user._id.toString();

    if (!isDriver && !isRider) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Already cancelled" });
    }

    // If was confirmed, restore seat
    if (booking.status === "confirmed") {
      await Ride.findByIdAndUpdate(booking.ride._id, {
        $inc: { availableSeats: 1 },
      });
    }

    booking.status = "cancelled";
    await booking.save();

    // Notify the other party
    if (isDriver) {
      await createNotification({
        userId: booking.rider._id,
        type: "booking_cancelled",
        title: "Booking Declined",
        message: `Sorry, ${booking.driver.name} has declined your ride request from ${booking.ride.from} to ${booking.ride.to}. Don't worry — there are other rides available!`,
        rideId: booking.ride._id,
      });
    } else {
      await createNotification({
        userId: booking.driver._id,
        type: "booking_cancelled",
        title: "Booking Cancelled",
        message: `${booking.rider.name} has cancelled their booking for the ride from ${booking.ride.from} to ${booking.ride.to}.`,
        rideId: booking.ride._id,
      });
    }

    res.json(booking);
  } catch (error) {
    console.error("Cancel Booking Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all bookings for a driver (incoming requests)
// @route   GET /api/bookings/driver
// @access  Private (driver)
const getDriverBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ driver: req.user._id })
      .populate("rider", "name mobile email")
      .populate("ride", "from to date time price")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Get Driver Bookings Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all bookings for a rider (my requests)
// @route   GET /api/bookings/rider
// @access  Private (rider)
const getRiderBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ rider: req.user._id })
      .populate("driver", "name mobile email")
      .populate("ride", "from to date time price")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Get Rider Bookings Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Check booking status for a specific ride (for the logged-in user)
// @route   GET /api/bookings/status/:rideId
// @access  Private
const getBookingStatus = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      rider: req.user._id,
      ride: req.params.rideId,
    });
    res.json({ booking: booking || null });
  } catch (error) {
    console.error("Get Booking Status Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  requestBooking,
  confirmBooking,
  cancelBooking,
  getDriverBookings,
  getRiderBookings,
  getBookingStatus,
};
