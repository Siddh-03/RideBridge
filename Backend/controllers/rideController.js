// ridebridge-backend/controllers/rideController.js

const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const { createNotification } = require("./notificationController");
const { escapeRegex, isValidObjectId } = require("../utils/validators");

const DAY_MS = 24 * 60 * 60 * 1000;
const DRIVER_FIELDS = "name rating vehicleType aadharVerified licenseVerified";
const VEHICLE_TYPES = ["bike", "car", "suv", "auto", "van", "other"];

// Ride dates are stored as UTC midnight of the chosen calendar day
const utcDayStart = (d) =>
  new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));

const isAtLeastOneHourAhead = (date, time) => {
  const rideDateTime = new Date(`${date}T${time}`);
  if (Number.isNaN(rideDateTime.getTime())) return false;
  return rideDateTime > new Date(Date.now() + 60 * 60 * 1000);
};

// Match on the first part of a location ("Pune" out of "Pune, Maharashtra")
// so that rides typed by hand and rides picked from autocomplete both match.
const locationRegex = (value) => {
  const firstPart = String(value).split(",")[0].trim();
  return new RegExp(escapeRegex(firstPart || String(value).trim()), "i");
};

/**
 * @desc    Create a new ride
 * @route   POST /api/rides
 * @access  Private (Driver only)
 */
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

  if (
    !from ||
    !to ||
    !date ||
    !time ||
    price === undefined ||
    price === "" ||
    !availableSeats
  ) {
    return res
      .status(400)
      .json({ message: "Please fill out all required fields." });
  }

  try {
    if (req.user.userType !== "driver") {
      return res
        .status(403)
        .json({ message: "Only drivers can create rides." });
    }

    const priceNumber = Number(price);
    const seatsNumber = Number(availableSeats);
    if (!Number.isFinite(priceNumber) || priceNumber < 0) {
      return res.status(400).json({ message: "Please enter a valid price." });
    }
    if (!Number.isInteger(seatsNumber) || seatsNumber < 1 || seatsNumber > 8) {
      return res
        .status(400)
        .json({ message: "Available seats must be between 1 and 8." });
    }

    if (!isAtLeastOneHourAhead(date, time)) {
      return res
        .status(400)
        .json({ message: "Ride time must be at least 1 hour in the future." });
    }

    const ride = new Ride({
      driver: req.user._id,
      from,
      to,
      date,
      time,
      price: priceNumber,
      availableSeats: seatsNumber,
      frequency,
      vehicleType: vehicleType
        ? String(vehicleType).toLowerCase()
        : req.user.vehicleType,
    });

    const createdRide = await ride.save();
    res.status(201).json(createdRide);
  } catch (error) {
    if (error.name === "ValidationError") {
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
    const query = { status: { $nin: ["cancelled", "completed"] } };

    if (from) query.from = locationRegex(from);
    if (to) query.to = locationRegex(to);
    if (seats && Number(seats) > 0) {
      query.availableSeats = { $gte: Number(seats) };
    }
    if (rideType && rideType !== "any") query.frequency = rideType;
    if (vehicleType && vehicleType !== "any") {
      query.vehicleType = String(vehicleType).toLowerCase();
    }

    const now = new Date();
    const todayStart = utcDayStart(now);
    const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
    const currentTime = now.toTimeString().slice(0, 5); // "HH:MM"
    const minTime = time && /^\d{2}:\d{2}$/.test(time) ? time : null;
    // Rides leaving today must still be in the future
    const todayMinTime = minTime && minTime > currentTime ? minTime : currentTime;

    if (date) {
      const searchDate = new Date(date);
      if (Number.isNaN(searchDate.getTime())) {
        return res.status(400).json({ message: "Invalid date" });
      }
      const dayStart = new Date(
        Date.UTC(
          searchDate.getUTCFullYear(),
          searchDate.getUTCMonth(),
          searchDate.getUTCDate()
        )
      );

      // Nothing to show for days that are already over
      if (dayStart.getTime() < todayStart.getTime()) {
        return res.json([]);
      }

      query.date = { $gte: dayStart, $lt: new Date(dayStart.getTime() + DAY_MS) };
      if (dayStart.getTime() === todayStart.getTime()) {
        query.time = { $gte: todayMinTime };
      } else if (minTime) {
        query.time = { $gte: minTime };
      }
    } else {
      const laterDays = { date: { $gte: tomorrowStart } };
      if (minTime) laterDays.time = { $gte: minTime };
      query.$or = [
        laterDays,
        {
          date: { $gte: todayStart, $lt: tomorrowStart },
          time: { $gte: todayMinTime },
        },
      ];
    }

    let rides = await Ride.find(query)
      .populate("driver", `${DRIVER_FIELDS} gender`)
      .sort({ date: 1, time: 1 })
      .limit(200);

    // Rides whose driver account no longer exists cannot be booked
    rides = rides.filter((ride) => ride.driver);

    if (gender && gender !== "any") {
      rides = rides.filter((ride) => ride.driver.gender === gender);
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Ride not found" });
    }
    const ride = await Ride.findById(req.params.id).populate(
      "driver",
      DRIVER_FIELDS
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
    // Bookings live in their own collection; older rides kept them embedded.
    const bookings = await Booking.find({
      rider: req.user._id,
      status: { $ne: "cancelled" },
    }).select("ride status");

    const bookingByRide = new Map(
      bookings.map((b) => [b.ride.toString(), b])
    );

    const rides = await Ride.find({
      $or: [
        { _id: { $in: bookings.map((b) => b.ride) } },
        { "bookings.userId": req.user._id },
      ],
    })
      .populate("driver", DRIVER_FIELDS)
      .sort({ date: -1 });

    res.json(
      rides.map((ride) => {
        const booking = bookingByRide.get(ride._id.toString());
        return {
          ...ride.toObject(),
          myBooking: booking
            ? { _id: booking._id, status: booking.status }
            : null,
        };
      })
    );
  } catch (error) {
    console.error("Error fetching booked rides:", error);
    res.status(500).json({ message: "Server error fetching booked rides" });
  }
};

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

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res
        .status(401)
        .json({ message: "User not authorized to update this ride" });
    }

    // Only these fields may be edited by the driver
    const { from, to, date, time, price, availableSeats, frequency, vehicleType } =
      req.body;

    // Only re-check the schedule when the driver actually changes it
    const currentDate = ride.date.toISOString().split("T")[0];
    const nextDate = date ? String(date).slice(0, 10) : currentDate;
    const nextTime = time || ride.time;
    if (nextDate !== currentDate || nextTime !== ride.time) {
      if (!isAtLeastOneHourAhead(nextDate, nextTime)) {
        return res
          .status(400)
          .json({ message: "Ride time must be at least 1 hour in the future" });
      }
    }

    if (from !== undefined) ride.from = from;
    if (to !== undefined) ride.to = to;
    if (date) ride.date = date;
    if (time) ride.time = time;
    if (frequency) ride.frequency = frequency;
    if (vehicleType) {
      const type = String(vehicleType).toLowerCase();
      if (VEHICLE_TYPES.includes(type)) ride.vehicleType = type;
    }
    if (price !== undefined && price !== "") {
      const priceNumber = Number(price);
      if (!Number.isFinite(priceNumber) || priceNumber < 0) {
        return res.status(400).json({ message: "Please enter a valid price." });
      }
      ride.price = priceNumber;
    }
    if (availableSeats !== undefined && availableSeats !== "") {
      const seatsNumber = Number(availableSeats);
      if (!Number.isInteger(seatsNumber) || seatsNumber < 0 || seatsNumber > 8) {
        return res
          .status(400)
          .json({ message: "Available seats must be between 0 and 8." });
      }
      ride.availableSeats = seatsNumber;
    }

    const updatedRide = await ride.save();
    res.json(updatedRide);
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res
        .status(400)
        .json({ message: `Validation Error: ${messages.join(", ")}` });
    }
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

    // Let riders with open requests know, and close those requests
    const openBookings = await Booking.find({
      ride: ride._id,
      status: { $in: ["pending", "confirmed"] },
    });

    await Booking.updateMany(
      { ride: ride._id, status: { $in: ["pending", "confirmed"] } },
      { status: "cancelled" }
    );

    await Promise.all(
      openBookings.map((booking) =>
        createNotification({
          userId: booking.rider,
          type: "booking_cancelled",
          title: "Ride Cancelled",
          message: `${req.user.name} cancelled the ride from ${ride.from} to ${ride.to}. Search again to find another ride.`,
        })
      )
    );

    await Ride.deleteOne({ _id: req.params.id });
    res.json({ message: "Ride removed successfully" });
  } catch (error) {
    console.error("Error deleting ride:", error);
    res.status(500).json({ message: "Server error deleting ride" });
  }
};

/**
 * @desc    Request to book a seat on a ride (legacy embedded bookings)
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

    ride.bookings.push({
      userId: req.user._id,
      seatsBooked: 1,
      status: "requested",
    });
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
 * @desc    Update booking status (confirm or cancel, legacy embedded bookings)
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
      if (booking.status === "cancelled") {
        return res.status(400).json({ message: "Booking is already cancelled" });
      }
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
