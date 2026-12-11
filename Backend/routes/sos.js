const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { createAlert, getMyAlerts } = require("../controllers/sosController");

// @route   POST /api/sos
// @desc    Raise an SOS alert
router.post("/", protect, createAlert);

// @route   GET /api/sos/mine
// @desc    Alerts raised by the logged-in user
router.get("/mine", protect, getMyAlerts);

module.exports = router;
