const express = require("express");
const connectDB = require("./config/db");
const cors = require("cors");
require("dotenv").config();

// --- NEW IMPORTS ---
const http = require("http"); // 1. Import http
const { Server } = require("socket.io"); // 2. Import Server from socket.io
const { initSocket } = require("./socket"); // 3. Import our new socket logic file

const app = express();

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:5173",
  "https://ridebridge-v2.web.app",
  "https://ridebridge-v2.firebaseapp.com",
  process.env.CLIENT_URL,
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
app.use(express.json({ extended: false }));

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

// --- NEW: Run the socket server logic ---
initSocket(io);

const PORT = process.env.PORT || 5000;

// --- IMPORTANT: Change app.listen to server.listen ---
server.listen(PORT, () => console.log(`Server started on port ${PORT}`));
