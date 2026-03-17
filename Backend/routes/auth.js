// ridebridge-backend/routes/auth.js
const express = require('express');
const router = express.Router();
const { registerUser, loginUser, otpLogin, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// @route   POST api/auth/register
router.post('/register', registerUser);

// @route   POST api/auth/login
router.post('/login', loginUser);

// @route   POST api/auth/otp-login
// @desc    Login via Firebase OTP verification
router.post('/otp-login', otpLogin);

// @route   GET api/auth/me
router.get('/me', protect, getMe);

module.exports = router;