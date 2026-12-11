// Backend/routes/admin.js

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { adminProtect } = require("../middleware/adminMiddleware");
const {
  getAdminStats,
  getDailyRideStats,
  getUserGrowth,
  getVehicleDistribution,
  getPopularRoutes,
  getAllUsers,
  getAllRides,
  deleteUser,
  deleteRide,
} = require("../controllers/adminController");
const { getAllAlerts, resolveAlert } = require("../controllers/sosController");

// All routes require auth + admin
router.use(protect, adminProtect);

// Dashboard stats
router.get("/stats", getAdminStats);
router.get("/daily-rides", getDailyRideStats);
router.get("/user-growth", getUserGrowth);
router.get("/vehicle-distribution", getVehicleDistribution);
router.get("/popular-routes", getPopularRoutes);

// User management
router.get("/users", getAllUsers);
router.delete("/users/:id", deleteUser);

// Ride management
router.get("/rides", getAllRides);
router.delete("/rides/:id", deleteRide);

// Safety alerts
router.get("/sos", getAllAlerts);
router.put("/sos/:id/resolve", resolveAlert);

module.exports = router;
