// ridebridge-backend/controllers/userController.js
const User = require("../models/User");
const { validateAadhar, validateLicense } = require("../utils/validators");

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  // The user object is already attached by the 'protect' middleware (excluding password)
  if (req.user) {
    res.json(req.user);
  } else {
    // This case is unlikely if 'protect' middleware is used, but good for safety
    res.status(404).json({ message: "User not found" });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (user) {
      // Update only allowed fields
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email; // Consider email verification if changed
      user.mobile = req.body.mobile || user.mobile; // Consider mobile verification if changed

      // Identity documents are re-validated whenever they change, so the
      // "verified" flags always describe the value that is stored.
      const { aadhar, license } = req.body;
      if (aadhar !== undefined && aadhar !== (user.aadhar || "")) {
        if (aadhar && !validateAadhar(aadhar)) {
          return res.status(400).json({ message: "Invalid Aadhaar number" });
        }
        user.aadhar = aadhar;
        user.aadharVerified = Boolean(aadhar);
      }
      if (license !== undefined && license !== (user.license || "")) {
        if (license && !validateLicense(license)) {
          return res.status(400).json({
            message:
              "Invalid Driving License format. Expected format: XX0020190001234",
          });
        }
        user.license = license;
        user.licenseVerified = Boolean(license);
      }

      // Only allow drivers to update vehicle details
      if (user.userType === "driver") {
        // FIX: Convert incoming vehicleType to lowercase before saving
        user.vehicleType =
          req.body.vehicleType !== undefined
            ? String(req.body.vehicleType).toLowerCase()
            : user.vehicleType;
        user.seats =
          req.body.seats !== undefined && req.body.seats !== ""
            ? req.body.seats
            : user.seats;
      }
      // Note: Don't allow changing userType or password here. Create separate endpoints if needed.

      const updatedUser = await user.save();

      // Return updated user data (excluding password)
      const { password, ...userWithoutPassword } = updatedUser.toObject();
      res.json({
        _id: userWithoutPassword._id,
        name: userWithoutPassword.name,
        email: userWithoutPassword.email,
        mobile: userWithoutPassword.mobile,
        aadhar: userWithoutPassword.aadhar,
        license: userWithoutPassword.license,
        aadharVerified: userWithoutPassword.aadharVerified,
        licenseVerified: userWithoutPassword.licenseVerified,
        userType: userWithoutPassword.userType,
        vehicleType: userWithoutPassword.vehicleType,
        seats: userWithoutPassword.seats,
        rating: userWithoutPassword.rating,
        createdAt: userWithoutPassword.createdAt,
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    console.error("Update User Profile Error:", error.message);
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res
        .status(400)
        .json({ message: `Validation Error: ${messages.join(", ")}` });
    }
    if (error.code === 11000) {
      // Handle potential duplicate key errors (email/mobile)
      return res.status(400).json({
        message: "Email or Mobile number already in use by another account.",
      });
    }
    res.status(500).json({ message: "Server error updating profile" });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
};
