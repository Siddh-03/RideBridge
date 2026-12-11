// ridebridge-backend/controllers/userController.js
const User = require("../models/User");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const {
  validateAadhar,
  validateLicense,
  isValidObjectId,
} = require("../utils/validators");

const MAX_AVATAR_BYTES = 200 * 1024;
const MAX_EMERGENCY_CONTACTS = 3;

// Confirms the uploaded bytes really are the image type they claim to be
const detectImageType = (buffer) => {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
};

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
      if (req.body.bio !== undefined) {
        user.bio = String(req.body.bio).slice(0, 200);
      }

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
        bio: userWithoutPassword.bio,
        avatarVersion: userWithoutPassword.avatarVersion,
        emergencyContacts: userWithoutPassword.emergencyContacts,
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

// @desc    Replace the user's emergency contacts
// @route   PUT /api/users/emergency-contacts
// @access  Private
const updateEmergencyContacts = async (req, res) => {
  try {
    const { contacts } = req.body;
    if (!Array.isArray(contacts)) {
      return res.status(400).json({ message: "contacts must be a list" });
    }
    if (contacts.length > MAX_EMERGENCY_CONTACTS) {
      return res.status(400).json({
        message: `You can save up to ${MAX_EMERGENCY_CONTACTS} emergency contacts`,
      });
    }

    const cleaned = [];
    for (const contact of contacts) {
      const name = String(contact?.name || "").trim();
      const phone = String(contact?.phone || "").replace(/[\s-]/g, "");
      const relation = String(contact?.relation || "").trim();
      if (!name) {
        return res.status(400).json({ message: "Every contact needs a name" });
      }
      if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) {
        return res.status(400).json({
          message: `${name}'s number doesn't look like a valid Indian mobile number`,
        });
      }
      cleaned.push({ name, phone: phone.replace(/^\+91/, ""), relation });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { emergencyContacts: cleaned },
      { new: true, runValidators: true }
    );
    res.json({ emergencyContacts: user.emergencyContacts });
  } catch (error) {
    console.error("Update Emergency Contacts Error:", error.message);
    res.status(500).json({ message: "Server error saving contacts" });
  }
};

// @desc    Upload or replace the profile photo
// @route   PUT /api/users/avatar
// @access  Private
const uploadAvatar = async (req, res) => {
  try {
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      String(req.body.image || "")
    );
    if (!match) {
      return res
        .status(400)
        .json({ message: "Please upload a PNG, JPEG or WebP image" });
    }

    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > MAX_AVATAR_BYTES) {
      return res.status(413).json({ message: "Photo must be under 200 KB" });
    }
    const type = detectImageType(buffer);
    if (!type) {
      return res.status(400).json({ message: "That file is not a valid image" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: buffer, avatarType: type, $inc: { avatarVersion: 1 } },
      { new: true }
    );
    res.json({ avatarVersion: user.avatarVersion });
  } catch (error) {
    console.error("Upload Avatar Error:", error.message);
    res.status(500).json({ message: "Server error saving photo" });
  }
};

// @desc    Remove the profile photo
// @route   DELETE /api/users/avatar
// @access  Private
const deleteAvatar = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { avatar: 1, avatarType: 1 },
      avatarVersion: 0,
    });
    res.json({ avatarVersion: 0 });
  } catch (error) {
    console.error("Delete Avatar Error:", error.message);
    res.status(500).json({ message: "Server error removing photo" });
  }
};

// @desc    Serve a user's profile photo
// @route   GET /api/users/:id/avatar
// @access  Public
const getAvatar = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).end();
    const user = await User.findById(req.params.id).select("+avatar +avatarType");
    if (!user || !user.avatar || !user.avatarType) return res.status(404).end();

    res.set({
      "Content-Type": user.avatarType,
      // The URL carries the photo version, so it can be cached for good
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    res.send(user.avatar);
  } catch (error) {
    console.error("Get Avatar Error:", error.message);
    res.status(500).end();
  }
};

// @desc    Public profile shown to other members before they share a ride
// @route   GET /api/users/:id/public
// @access  Public
const getPublicProfile = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "User not found" });
    }
    const user = await User.findById(req.params.id).select(
      "name userType rating aadharVerified licenseVerified vehicleType seats createdAt bio avatarVersion"
    );
    if (!user || user.userType === "admin") {
      return res.status(404).json({ message: "User not found" });
    }

    const [ridesOffered, tripsDriven, tripsTaken, reviewCount, ratingAgg, reviews] =
      await Promise.all([
        Ride.countDocuments({ driver: user._id, status: { $ne: "cancelled" } }),
        Ride.countDocuments({ driver: user._id, status: "completed" }),
        Booking.countDocuments({ rider: user._id, status: "completed" }),
        Review.countDocuments({ reviewee: user._id }),
        Review.aggregate([
          { $match: { reviewee: user._id } },
          { $group: { _id: null, average: { $avg: "$rating" } } },
        ]),
        Review.find({ reviewee: user._id })
          .populate("reviewer", "name avatarVersion")
          .sort({ createdAt: -1 })
          .limit(5),
      ]);

    res.json({
      user,
      stats: {
        ridesOffered,
        tripsCompleted: tripsDriven + tripsTaken,
        reviewCount,
        averageRating: ratingAgg[0]
          ? Math.round(ratingAgg[0].average * 10) / 10
          : null,
      },
      reviews,
    });
  } catch (error) {
    console.error("Get Public Profile Error:", error.message);
    res.status(500).json({ message: "Server error fetching profile" });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  updateEmergencyContacts,
  uploadAvatar,
  deleteAvatar,
  getAvatar,
  getPublicProfile,
};
