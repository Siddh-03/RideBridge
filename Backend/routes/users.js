// ridebridge-backend/routes/users.js
const express = require('express');
const router = express.Router();
const { getUserProfile, updateUserProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware'); // Import the protect middleware

// @route   GET api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, getUserProfile); // Protect this route

// @route   PUT api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, updateUserProfile); // Protect this route

module.exports = router;