const mongoose = require("mongoose");

const sosAlertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ride",
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    // Last known position shared by the browser, when the user allowed it
    location: {
      lat: Number,
      lng: Number,
      accuracy: Number,
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    resolvedAt: Date,
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

sosAlertSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("SosAlert", sosAlertSchema);
