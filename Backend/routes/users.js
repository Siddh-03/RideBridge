// ridebridge-backend/routes/users.js
const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  updateEmergencyContacts,
  uploadAvatar,
  deleteAvatar,
  getAvatar,
  getPublicProfile,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware'); // Import the protect middleware

// @route   GET api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, getUserProfile); // Protect this route

// @route   PUT api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, updateUserProfile); // Protect this route

// @route   PUT api/users/emergency-contacts
// @desc    Replace the user's emergency contacts
// @access  Private
router.put('/emergency-contacts', protect, updateEmergencyContacts);

// @route   PUT api/users/avatar
// @route   DELETE api/users/avatar
// @desc    Upload, replace or remove the profile photo
// @access  Private
router.put('/avatar', protect, uploadAvatar);
router.delete('/avatar', protect, deleteAvatar);

// @route   GET api/users/:id/avatar
// @desc    Profile photo of any member
// @access  Public
router.get('/:id/avatar', getAvatar);

// @route   GET api/users/:id/public
// @desc    Public profile with ratings and recent reviews
// @access  Public
router.get('/:id/public', getPublicProfile);

module.exports = router;