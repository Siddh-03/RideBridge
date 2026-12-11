const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Ride = require("./models/Ride");
const Conversation = require("./models/Conversation");
const Message = require("./models/Message");
const { isValidObjectId } = require("./utils/validators");
const { setIO } = require("./utils/realtime");

const MAX_MESSAGE_LENGTH = 2000;

const initSocket = (io) => {
  setIO(io);

  // --- Socket.IO Middleware for Authentication ---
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

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Authentication error: Token is invalid."));
    }
  });

  // --- Main Connection Handler ---
  io.on("connection", (socket) => {
    const userId = socket.user.id;

    // Every user joins a room named after their own ID. Emitting to that
    // room reaches all of their open tabs and devices.
    socket.join(userId);

    socket.on("sendMessage", async (payload = {}) => {
      try {
        const { rideId, receiverId } = payload;
        const body = typeof payload.body === "string" ? payload.body.trim() : "";

        if (!body || !isValidObjectId(rideId) || !isValidObjectId(receiverId)) {
          return socket.emit("chatError", { message: "Message could not be sent." });
        }
        if (receiverId === userId) {
          return socket.emit("chatError", { message: "You cannot message yourself." });
        }
        if (body.length > MAX_MESSAGE_LENGTH) {
          return socket.emit("chatError", { message: "Message is too long." });
        }

        // A ride conversation is always between the driver and one rider
        const ride = await Ride.findById(rideId).select("driver");
        if (!ride) {
          return socket.emit("chatError", { message: "This ride no longer exists." });
        }
        const driverId = ride.driver.toString();
        if (driverId !== userId && driverId !== receiverId) {
          return socket.emit("chatError", { message: "You can only chat with the driver of this ride." });
        }

        let conversation = await Conversation.findOne({
          ride: rideId,
          participants: { $all: [userId, receiverId] },
        });

        if (!conversation) {
          conversation = await Conversation.create({
            ride: rideId,
            participants: [userId, receiverId],
          });
        }

        const newMessage = await Message.create({
          conversationId: conversation._id,
          sender: userId,
          receiver: receiverId,
          body,
        });

        conversation.lastMessage = newMessage._id;
        await conversation.save();

        // Deliver to the receiver and echo back to all of the sender's tabs
        io.to(receiverId).to(userId).emit("receiveMessage", newMessage);
      } catch (error) {
        console.error("Error in sendMessage:", error);
        socket.emit("chatError", { message: "Failed to send message." });
      }
    });
  });
};

module.exports = { initSocket };
