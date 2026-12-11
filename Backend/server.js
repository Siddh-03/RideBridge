const express = require("express");
const connectDB = require("./config/db");
const cors = require("cors");
require("dotenv").config();

// --- NEW IMPORTS ---
const http = require("http"); // 1. Import http
const { Server } = require("socket.io"); // 2. Import Server from socket.io
const { initSocket } = require("./socket"); // 3. Import our new socket logic file

const app = express();

// Allowed frontend origins (CLIENT_URL may hold several, comma separated)
const allowedOrigins = [
  "http://localhost:5173",
  "https://ridebridge-v2.web.app",
  "https://ridebridge-v2.firebaseapp.com",
  ...(process.env.CLIENT_URL || "").split(",").map((url) => url.trim()),
].filter(Boolean);

// --- NEW: Create HTTP server and wrap the Express app ---
const server = http.createServer(app);

// --- NEW: Initialize Socket.IO server ---
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// Connect Database
connectDB();

// Init Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));
// Profile photos arrive as small base64 images, so allow a little more
// than the 100kb default
app.use(express.json({ limit: "400kb" }));

// Define Routes
app.get("/", (req, res) => res.send("API Running"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/rides", require("./routes/rides"));
app.use("/api/chat", require("./routes/chat"));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/bookings", require("./routes/bookings"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/sos", require("./routes/sos"));

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Central error handler (malformed JSON, blocked origins, uncaught errors)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Origin not allowed" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "That upload is too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({ message: "Server error" });
});

// --- NEW: Run the socket server logic ---
initSocket(io);

const PORT = process.env.PORT || 5000;

// --- IMPORTANT: Change app.listen to server.listen ---
server.listen(PORT, () => console.log(`Server started on port ${PORT}`));
