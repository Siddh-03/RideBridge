const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Ride = require("../models/Ride");
const User = require("../models/User");

// @desc    Get all conversations for the logged-in user
// @route   GET /api/chat/conversations
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = await Conversation.find({ participants: userId })
      .populate({
        path: "participants",
        select: "name", // Get name of all participants
      })
      .populate("lastMessage") // Get the last message
      .populate("ride", "driver") // Get ride to find driver ID
      .sort({ updatedAt: -1 }); // Show newest first

    const formattedConversations = conversations.map((convo) => {
      let recipient;

      // Check if I am the driver of this ride
      if (req.user.id === convo.ride.driver.toString()) {
        // I am the DRIVER, so the recipient is the other participant
        recipient = convo.participants.find((p) => p._id.toString() !== userId);
      } else {
        // I am the RIDER, so the recipient is the driver
        recipient = convo.participants.find(
          (p) => p._id.toString() === convo.ride.driver.toString()
        );
      }

      // Fallback in case user was deleted
      if (!recipient) {
        recipient = { _id: null, name: "Deleted User" };
      }

      return {
        _id: convo._id, // Conversation ID
        rideId: convo.ride._id,
        lastMessage: convo.lastMessage,
        updatedAt: convo.updatedAt,
        recipient: {
          // The person we are talking to
          _id: recipient._id,
          name: recipient.name,
        },
      };
    });

    res.json(formattedConversations);
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
};

// @desc    Get messages for a ride.
// @route   GET /api/chat/ride/:rideId
exports.getMessagesForRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user.id;

    // Find the conversation. It should exist from the "book" click.
    const conversation = await Conversation.findOne({
      ride: rideId,
      participants: userId, // Make sure user is part of it
    });

    if (!conversation) {
      // If it doesn't exist for some reason, return empty
      return res.json([]);
    }

    const messages = await Message.find({
      conversationId: conversation._id,
    }).sort({ createdAt: 1 }); // Get oldest first

    res.json(messages);
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
};
