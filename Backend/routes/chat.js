const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getConversations, getMessagesForRide } = require('../controllers/chatController');

// @route   GET api/chat/conversations
// @desc    Get all conversations for the logged-in user
// @access  Private
router.get('/conversations', protect, getConversations);

// @route   GET api/chat/ride/:rideId
// @desc    Get all messages for a conversation related to a ride
// @access  Private
router.get('/ride/:rideId', protect, getMessagesForRide);

module.exports = router;