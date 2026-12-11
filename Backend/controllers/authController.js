// ridebridge-backend/controllers/authController.js
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { validateAadhar, validateLicense } = require("../utils/validators");
require("dotenv").config();

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const {
    name,
    mobile,
    email,
    password,
    aadhar,
    license,
    userType,
    vehicleType,
    seats,
  } = req.body;

  try {
    if (!name || !mobile || !email || !password) {
      return res
        .status(400)
        .json({ message: "Please provide name, mobile, email, and password" });
    }

    // Accounts can only self-register as rider or driver
    const role = userType === "driver" ? "driver" : "rider";

    if (!/^[6-9]\d{9}$/.test(String(mobile))) {
      return res
        .status(400)
        .json({ message: "Please enter a valid 10-digit mobile number" });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const userExistsByEmail = await User.findOne({ email });
    if (userExistsByEmail) {
      return res
        .status(400)
        .json({ message: "User with this email already exists" });
    }
    const userExistsByMobile = await User.findOne({ mobile });
    if (userExistsByMobile) {
      return res
        .status(400)
        .json({ message: "User with this mobile number already exists" });
    }

    // --- Aadhaar Validation (Verhoeff Algorithm) ---
    let aadharVerified = false;
    if (aadhar) {
      aadharVerified = validateAadhar(aadhar);
      if (!aadharVerified) {
        return res.status(400).json({ message: "Invalid Aadhaar number" });
      }
    }

    // --- DL Validation (Format Check) ---
    let licenseVerified = false;
    if (license) {
      licenseVerified = validateLicense(license);
      if (!licenseVerified) {
        return res.status(400).json({ message: "Invalid Driving License format. Expected format: XX0020190001234" });
      }
    }

    const userData = {
      name,
      mobile,
      email,
      password,
      aadhar,
      license,
      aadharVerified,
      licenseVerified,
      userType: role,
      vehicleType: vehicleType ? String(vehicleType).toLowerCase() : undefined,
      seats: seats === "" || seats === null ? undefined : seats,
    };

    const user = await User.create(userData);

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        userType: user.userType,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.error("Registration Error:", error);
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Email or Mobile number already in use." });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    res.status(500).json({ message: "Server error during registration" });
  }
};

// @desc    Authenticate user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { emailOrMobile, password } = req.body;

  try {
    if (!emailOrMobile || !password) {
      return res
        .status(400)
        .json({ message: "Please provide email/mobile and password" });
    }

    const user = await User.findOne({
      $or: [{ email: emailOrMobile }, { mobile: emailOrMobile }],
    }).select("+password");

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        userType: user.userType,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid credentials" });
    }
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Server error during login" });
  }
};

// @desc    OTP Login - Verify Firebase token and issue JWT
// @route   POST /api/auth/otp-login
// @access  Public
const otpLogin = async (req, res) => {
  const { firebaseIdToken } = req.body;

  if (!firebaseIdToken) {
    return res.status(400).json({ message: "Firebase ID token is required" });
  }

  try {
    // Firebase Admin SDK verification
    const admin = require("firebase-admin");
    if (!admin.apps.length) {
      let serviceAccount;
      if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        // Production: parse JSON from environment variable
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      } else {
        // Local dev: read from file
        const path = require("path");
        const serviceAccountPath = path.resolve(
          __dirname,
          "..",
          process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccountKey.json"
        );
        serviceAccount = require(serviceAccountPath);
      }
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    const decodedToken = await admin.auth().verifyIdToken(firebaseIdToken);
    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      return res
        .status(400)
        .json({ message: "Phone number not found in token" });
    }

    // Remove country code for matching (e.g., +91 -> 10-digit number)
    const mobileNumber = phoneNumber.replace(/^\+91/, "");

    // Find user by mobile number
    let user = await User.findOne({ mobile: mobileNumber });

    if (!user) {
      // Auto-create a minimal user account
      user = await User.create({
        name: `User_${mobileNumber.slice(-4)}`,
        mobile: mobileNumber,
        email: `${mobileNumber}@ridebridge.phone`,
        password: `otp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        userType: "rider",
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      userType: user.userType,
      token: generateToken(user._id),
      isNewUser: !user.email || user.email.includes("@ridebridge.phone"),
    });
  } catch (error) {
    console.error("OTP Login Error:", error);
    res.status(500).json({ message: "Server error during OTP login" });
  }
};

// @desc    Get current logged-in user details
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("GetMe Error:", error);
    res.status(500).json({ message: "Server error fetching user data" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  otpLogin,
  getMe,
};
