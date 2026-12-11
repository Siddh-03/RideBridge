// Backend/controllers/adminController.js

const User = require("../models/User");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const SosAlert = require("../models/SosAlert");
const { escapeRegex } = require("../utils/validators");

// @desc    Get aggregate dashboard stats
// @route   GET /api/admin/stats
const getAdminStats = async (req, res) => {
  try {
    const [totalUsers, totalDrivers, totalRiders, totalRides, totalBookings, totalReviews] =
      await Promise.all([
        User.countDocuments({ userType: { $ne: "admin" } }),
        User.countDocuments({ userType: "driver" }),
        User.countDocuments({ userType: "rider" }),
        Ride.countDocuments(),
        Booking.countDocuments(),
        Review.countDocuments(),
      ]);

    // Value of confirmed seats: bookings collection plus older embedded bookings
    const [bookingRevenue, legacyRevenue] = await Promise.all([
      Booking.aggregate([
        { $match: { status: { $in: ["confirmed", "completed"] } } },
        {
          $lookup: {
            from: "rides",
            localField: "ride",
            foreignField: "_id",
            as: "ride",
          },
        },
        { $unwind: "$ride" },
        { $group: { _id: null, total: { $sum: "$ride.price" } } },
      ]),
      Ride.aggregate([
        { $unwind: "$bookings" },
        { $match: { "bookings.status": "confirmed" } },
        { $group: { _id: null, total: { $sum: "$price" } } },
      ]),
    ]);
    const totalRevenue =
      (bookingRevenue[0]?.total || 0) + (legacyRevenue[0]?.total || 0);

    // Active rides (upcoming)
    const activeRides = await Ride.countDocuments({ date: { $gte: new Date() } });

    // Average rating
    const avgRatingResult = await User.aggregate([
      { $match: { userType: { $ne: "admin" }, rating: { $exists: true } } },
      { $group: { _id: null, avg: { $avg: "$rating" } } },
    ]);
    const avgRating = avgRatingResult[0]?.avg || 5.0;

    // Today's stats
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const ridesToday = await Ride.countDocuments({ createdAt: { $gte: todayStart } });
    const usersToday = await User.countDocuments({ createdAt: { $gte: todayStart } });

    // Verified docs count
    const aadharVerified = await User.countDocuments({ aadharVerified: true });
    const licenseVerified = await User.countDocuments({ licenseVerified: true });
    const openSosAlerts = await SosAlert.countDocuments({ status: "open" });

    res.json({
      totalUsers,
      totalDrivers,
      totalRiders,
      totalRides,
      activeRides,
      totalBookings,
      totalReviews,
      totalRevenue,
      avgRating: Math.round(avgRating * 10) / 10,
      ridesToday,
      usersToday,
      aadharVerified,
      licenseVerified,
      openSosAlerts,
    });
  } catch (error) {
    console.error("Admin Stats Error:", error);
    res.status(500).json({ message: "Server error fetching stats" });
  }
};

// @desc    Get daily ride creation stats (last 30 days)
// @route   GET /api/admin/daily-rides
const getDailyRideStats = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyRides = await Ride.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          revenue: { $sum: "$price" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in missing days with 0
    const result = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const found = dailyRides.find((d) => d._id === dateStr);
      result.push({
        date: dateStr,
        label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        rides: found?.count || 0,
        revenue: found?.revenue || 0,
      });
    }

    res.json(result);
  } catch (error) {
    console.error("Daily Rides Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get user registration growth (last 30 days)
// @route   GET /api/admin/user-growth
const getUserGrowth = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyUsers = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo }, userType: { $ne: "admin" } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            userType: "$userType",
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.date": 1 } },
    ]);

    const result = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const drivers = dailyUsers.find((d) => d._id.date === dateStr && d._id.userType === "driver")?.count || 0;
      const riders = dailyUsers.find((d) => d._id.date === dateStr && d._id.userType === "rider")?.count || 0;
      result.push({
        date: dateStr,
        label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        drivers,
        riders,
        total: drivers + riders,
      });
    }

    res.json(result);
  } catch (error) {
    console.error("User Growth Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get vehicle type distribution
// @route   GET /api/admin/vehicle-distribution
const getVehicleDistribution = async (req, res) => {
  try {
    const distribution = await Ride.aggregate([
      { $match: { vehicleType: { $exists: true, $ne: "" } } },
      { $group: { _id: "$vehicleType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json(distribution.map((d) => ({ name: d._id, value: d.count })));
  } catch (error) {
    console.error("Vehicle Distribution Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get most popular routes
// @route   GET /api/admin/popular-routes
const getPopularRoutes = async (req, res) => {
  try {
    const routes = await Ride.aggregate([
      { $group: { _id: { from: "$from", to: "$to" }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json(
      routes.map((r) => ({
        route: `${r._id.from} → ${r._id.to}`,
        from: r._id.from,
        to: r._id.to,
        count: r.count,
      }))
    );
  } catch (error) {
    console.error("Popular Routes Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all users (paginated, searchable)
// @route   GET /api/admin/users?page=1&limit=20&search=&type=
const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = escapeRegex(req.query.search || "");
    const type = req.query.type || "";

    const query = { userType: { $ne: "admin" } };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ];
    }
    if (type && type !== "all") {
      query.userType = type;
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -emergencyContacts")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(query),
    ]);

    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error("Get Users Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all rides (paginated, searchable)
// @route   GET /api/admin/rides?page=1&limit=20&search=
const getAllRides = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = escapeRegex(req.query.search || "");

    const query = {};
    if (search) {
      query.$or = [
        { from: { $regex: search, $options: "i" } },
        { to: { $regex: search, $options: "i" } },
      ];
    }

    const [rides, total] = await Promise.all([
      Ride.find(query)
        .populate("driver", "name email mobile")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Ride.countDocuments(query),
    ]);

    res.json({ rides, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error("Get Rides Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.userType === "admin") return res.status(400).json({ message: "Cannot delete admin" });

    await User.findByIdAndDelete(req.params.id);
    // Also delete their rides and close any bookings tied to them
    const rideIds = await Ride.find({ driver: req.params.id }).distinct("_id");
    await Ride.deleteMany({ driver: req.params.id });
    await Booking.deleteMany({
      $or: [
        { rider: req.params.id },
        { driver: req.params.id },
        { ride: { $in: rideIds } },
      ],
    });

    res.json({ message: "User deleted" });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Delete a ride
// @route   DELETE /api/admin/rides/:id
const deleteRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: "Ride not found" });

    await Ride.findByIdAndDelete(req.params.id);
    await Booking.updateMany(
      { ride: req.params.id, status: { $in: ["pending", "confirmed"] } },
      { status: "cancelled" }
    );
    res.json({ message: "Ride deleted" });
  } catch (error) {
    console.error("Delete Ride Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getAdminStats,
  getDailyRideStats,
  getUserGrowth,
  getVehicleDistribution,
  getPopularRoutes,
  getAllUsers,
  getAllRides,
  deleteUser,
  deleteRide,
};
