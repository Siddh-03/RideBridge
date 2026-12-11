const SosAlert = require("../models/SosAlert");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const User = require("../models/User");
const { createNotification } = require("./notificationController");
const { emitToUser } = require("../utils/realtime");
const { isValidObjectId } = require("../utils/validators");

const DUPLICATE_WINDOW_MS = 60 * 1000;

const cleanLocation = (location) => {
  if (!location) return undefined;
  const lat = Number(location.lat);
  const lng = Number(location.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return undefined;
  const accuracy = Number(location.accuracy);
  return {
    lat,
    lng,
    accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? Math.round(accuracy) : undefined,
  };
};

// @desc    Raise an SOS alert for the safety team
// @route   POST /api/sos
// @access  Private
const createAlert = async (req, res) => {
  try {
    const { rideId, message } = req.body;
    const location = cleanLocation(req.body.location);

    // Only link the alert to a ride the user is actually part of
    let ride = null;
    if (isValidObjectId(rideId)) {
      const candidate = await Ride.findById(rideId).select("driver from to date time");
      if (candidate) {
        const isDriver = candidate.driver.toString() === req.user._id.toString();
        const isRider =
          !isDriver &&
          (await Booking.exists({
            ride: candidate._id,
            rider: req.user._id,
            status: { $ne: "cancelled" },
          }));
        if (isDriver || isRider) ride = candidate;
      }
    }

    // Tapping the button repeatedly should update one alert, not create many
    const recent = await SosAlert.findOne({
      user: req.user._id,
      status: "open",
      createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    });
    if (recent) {
      if (location) recent.location = location;
      if (ride && !recent.ride) recent.ride = ride._id;
      await recent.save();
      return res.json({ alert: recent, duplicate: true });
    }

    const alert = await SosAlert.create({
      user: req.user._id,
      ride: ride?._id,
      message: typeof message === "string" ? message.slice(0, 500) : undefined,
      location,
    });

    // Tell every admin, live if they are online
    const admins = await User.find({ userType: "admin" }).select("_id");
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          type: "sos_alert",
          title: "SOS alert raised",
          message: `${req.user.name} (+91 ${req.user.mobile}) needs help${
            ride ? ` on the ride from ${ride.from} to ${ride.to}` : ""
          }.`,
          rideId: ride?._id,
        })
      )
    );
    admins.forEach((admin) => emitToUser(admin._id, "sosAlert", { alertId: alert._id }));

    res.status(201).json({ alert, duplicate: false });
  } catch (error) {
    console.error("Create SOS Alert Error:", error);
    res.status(500).json({ message: "Server error raising alert" });
  }
};

// @desc    Alerts raised by the logged-in user
// @route   GET /api/sos/mine
// @access  Private
const getMyAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find({ user: req.user._id })
      .populate("ride", "from to date time")
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(alerts);
  } catch (error) {
    console.error("Get My SOS Alerts Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    All alerts, newest first (open ones on top)
// @route   GET /api/admin/sos
// @access  Admin
const getAllAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find()
      .populate("user", "name mobile email userType emergencyContacts")
      .populate({
        path: "ride",
        select: "from to date time driver status",
        populate: { path: "driver", select: "name mobile" },
      })
      .populate("resolvedBy", "name")
      .sort({ status: 1, createdAt: -1 })
      .limit(100);
    const openCount = await SosAlert.countDocuments({ status: "open" });
    res.json({ alerts, openCount });
  } catch (error) {
    console.error("Get SOS Alerts Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Mark an alert as handled
// @route   PUT /api/admin/sos/:id/resolve
// @access  Admin
const resolveAlert = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Alert not found" });
    }
    const alert = await SosAlert.findById(req.params.id);
    if (!alert) return res.status(404).json({ message: "Alert not found" });
    if (alert.status === "resolved") {
      return res.status(400).json({ message: "Alert is already resolved" });
    }

    alert.status = "resolved";
    alert.resolvedBy = req.user._id;
    alert.resolvedAt = new Date();
    if (typeof req.body.note === "string") {
      alert.resolutionNote = req.body.note.slice(0, 500);
    }
    await alert.save();
    res.json(alert);
  } catch (error) {
    console.error("Resolve SOS Alert Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { createAlert, getMyAlerts, getAllAlerts, resolveAlert };
