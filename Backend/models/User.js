// ridebridge-backend/models/User.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  mobile: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false }, // Hide password by default
  aadhar: { type: String },
  license: { type: String },
  aadharVerified: { type: Boolean, default: false },
  licenseVerified: { type: Boolean, default: false },
  userType: { type: String, enum: ['rider', 'driver', 'admin'], default: 'rider' },
  // --- FIX: Added 'auto' and 'van' to the list of allowed values ---
  vehicleType: { type: String, enum: ['bike', 'car', 'suv', 'auto', 'van', 'other', ''] },
  seats: { type: Number, min: 1, max: 8 },
  rating: { type: Number, default: 5.0 },
  bio: { type: String, trim: true, maxlength: 200 },
  // Profile photo, stored as a small resized image. Never loaded by default.
  avatar: { type: Buffer, select: false },
  avatarType: { type: String, select: false },
  // Bumped on every change so browsers know when to refetch the photo
  avatarVersion: { type: Number, default: 0 },
  // People to reach in an emergency (shown on the SOS screen)
  emergencyContacts: {
    type: [
      {
        name: { type: String, required: true, trim: true, maxlength: 60 },
        phone: { type: String, required: true, trim: true, maxlength: 15 },
        relation: { type: String, trim: true, maxlength: 30 },
      },
    ],
    default: [],
  },
  createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare password
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);