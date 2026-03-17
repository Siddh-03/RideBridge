const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Conversation = require("./models/Conversation");
const Message = require("./models/Message");

// This object will track which user is connected to which socket
const userSocketMap = {}; // { userId: socket.id }

const initSocket = (io) => {
  // --- Socket.IO Middleware for Authentication ---
  // This runs for EVERY new connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error("Authentication error: No token provided."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        return next(new Error("Authentication error: User not found."));
      }

      socket.user = user; // Attach user to the socket object
      next();
    } catch (error) {
      next(new Error("Authentication error: Token is invalid."));
    }
  });

  // --- Main Connection Handler ---
  io.on("connection", (socket) => {
    console.log(
      `User connected: ${socket.user.name} (Socket ID: ${socket.id})`
    );

    const userId = socket.user.id;
    userSocketMap[userId] = socket.id;

    // --- 1. Handle user joining their private room ---
    // We make each user join a room named after their own User ID.
    // This makes it easy to send a message to a specific user.
    socket.join(userId);

    // --- 2. Handle a new message being sent ---
    socket.on("sendMessage", async ({ rideId, receiverId, body }) => {
      try {
        const senderId = socket.user.id;

        // Find or create the conversation
        let conversation = await Conversation.findOne({
          ride: rideId,
          participants: { $all: [senderId, receiverId] },
        });

        if (!conversation) {
          conversation = await Conversation.create({
            ride: rideId,
            participants: [senderId, receiverId],
          });
        }

        // Create the new message
        const newMessage = await Message.create({
          conversationId: conversation._id,
          sender: senderId,
          receiver: receiverId,
          body,
        });

        // Update the conversation's last message
        conversation.lastMessage = newMessage._id;
        await conversation.save();

        // --- 3. Emit the message to the receiver ---
        const receiverSocketId = userSocketMap[receiverId];
        if (receiverSocketId) {
          // Send to the specific receiver's room
          io.to(receiverSocketId).emit("receiveMessage", newMessage);
        }

        // --- 4. Emit the message back to the sender ---
        // This confirms the message was sent and updates the sender's UI
        socket.emit("receiveMessage", newMessage);
      } catch (error) {
        console.error("Error in sendMessage:", error);
        socket.emit("chatError", { message: "Failed to send message." });
      }
    });

    // --- 5. Handle user disconnecting ---
    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.user.name}`);
      delete userSocketMap[userId];
    });
  });
};

module.exports = { initSocket };
