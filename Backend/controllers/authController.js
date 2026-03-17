// ridebridge-backend/controllers/authController.js
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// ========== Aadhaar Verhoeff Checksum Validation ==========
// The Verhoeff algorithm is used by UIDAI for Aadhaar number validation
const verhoeffD = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,2,3,4,0,6,7,8,9,5],
  [2,3,4,0,1,7,8,9,5,6],
  [3,4,0,1,2,8,9,5,6,7],
  [4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],
  [6,5,9,8,7,1,0,4,3,2],
  [7,6,5,9,8,2,1,0,4,3],
  [8,7,6,5,9,3,2,1,0,4],
  [9,8,7,6,5,4,3,2,1,0],
];
const verhoeffP = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,5,7,6,2,8,3,0,9,4],
  [5,8,0,3,7,9,6,1,4,2],
  [8,9,1,6,0,4,3,5,2,7],
  [9,4,5,3,1,2,6,8,7,0],
  [4,2,8,6,5,7,3,9,0,1],
  [2,7,9,3,8,0,6,4,1,5],
  [7,0,4,6,9,1,3,2,5,8],
];
const verhoeffInv = [0,4,3,2,1,5,6,7,8,9];

function validateAadhar(aadhar) {
  const num = aadhar.replace(/\s/g, "");
  if (!/^\d{12}$/.test(num)) return false;
  // Verhoeff checksum
  let c = 0;
  const digits = num.split("").map(Number).reverse();
  for (let i = 0; i < digits.length; i++) {
    c = verhoeffD[c][verhoeffP[i % 8][digits[i]]];
  }
  return c === 0;
}

// ========== Driving License Format Validation ==========
function validateLicense(license) {
  const dl = license.replace(/[\s-]/g, "").toUpperCase();
  // Indian DL format: 2 state letters + 2 RTO digits + 4 year digits + 7 serial digits = 15 chars
  // Or some states use 13 chars. Accept both.
  return /^[A-Z]{2}\d{13}$/.test(dl) || /^[A-Z]{2}\d{2}\s?\d{4}\s?\d{7}$/.test(dl);
}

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
      userType,
      vehicleType,
      seats,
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
