const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ConversationSchema = new Schema(
  {
    // Array of 2 participants: the rider and the driver
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // Link the conversation to a specific ride
    ride: {
      type: Schema.Types.ObjectId,
      ref: "Ride",
    },
    // Store the last message for chat list previews
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Conversation", ConversationSchema);
