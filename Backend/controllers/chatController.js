const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { isValidObjectId } = require("../utils/validators");

// @desc    Get all conversations for the logged-in user
// @route   GET /api/chat/conversations
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = await Conversation.find({ participants: userId })
      .populate({ path: "participants", select: "name avatarVersion" })
      .populate("lastMessage")
      .populate("ride", "driver from to date time")
      .sort({ updatedAt: -1 });

    const formattedConversations = conversations
      // Skip conversations whose ride has since been deleted
      .filter((convo) => convo.ride)
      .map((convo) => {
        // The recipient is simply the other participant
        const recipient = convo.participants.find(
          (p) => p && p._id.toString() !== userId
        ) || { _id: null, name: "Deleted User" };

        return {
          _id: convo._id,
          rideId: convo.ride._id,
          ride: {
            _id: convo.ride._id,
            from: convo.ride.from,
            to: convo.ride.to,
            date: convo.ride.date,
            time: convo.ride.time,
          },
          lastMessage: convo.lastMessage,
          updatedAt: convo.updatedAt,
          recipient: {
            _id: recipient._id,
            name: recipient.name,
            avatarVersion: recipient.avatarVersion || 0,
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
// @route   GET /api/chat/ride/:rideId?with=<userId>
exports.getMessagesForRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user.id;
    const otherUserId = req.query.with;

    if (!isValidObjectId(rideId)) {
      return res.json([]);
    }

    // A driver can have one conversation per rider on the same ride, so
    // narrow it down to the other participant when the client tells us who.
    const participants = isValidObjectId(otherUserId)
      ? { $all: [userId, otherUserId] }
      : userId;

    const conversation = await Conversation.findOne({
      ride: rideId,
      participants,
    }).sort({ updatedAt: -1 });

    if (!conversation) {
      return res.json([]);
    }

    const messages = await Message.find({
      conversationId: conversation._id,
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
};
