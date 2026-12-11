const Review = require("../models/Review");
const User = require("../models/User");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const { isValidObjectId } = require("../utils/validators");

// @desc    Create a review (post-ride)
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
  const { revieweeId, rideId, rating, comment } = req.body;

  try {
    if (!revieweeId || !rideId || !rating) {
      return res
        .status(400)
        .json({ message: "revieweeId, rideId, and rating are required" });
    }

    if (!isValidObjectId(revieweeId) || !isValidObjectId(rideId)) {
      return res.status(400).json({ message: "Invalid ride or user" });
    }

    const ratingNumber = Number(rating);
    if (!Number.isInteger(ratingNumber) || ratingNumber < 1 || ratingNumber > 5) {
      return res
        .status(400)
        .json({ message: "Rating must be a whole number from 1 to 5" });
    }

    const reviewerId = req.user._id.toString();
    if (revieweeId === reviewerId) {
      return res.status(400).json({ message: "You cannot review yourself" });
    }

    // Reviews are only allowed between people who actually shared the ride
    const ride = await Ride.findById(rideId).select("driver bookings");
    if (!ride) {
      return res.status(404).json({ message: "Ride not found" });
    }
    const driverId = ride.driver.toString();
    const wasPassenger = async (userId) =>
      ride.bookings.some(
        (b) => b.userId.toString() === userId && b.status !== "cancelled"
      ) ||
      Boolean(
        await Booking.exists({
          ride: rideId,
          rider: userId,
          status: { $in: ["confirmed", "completed"] },
        })
      );

    const riderId = reviewerId === driverId ? revieweeId : reviewerId;
    const otherIsDriver = reviewerId === driverId || revieweeId === driverId;
    if (!otherIsDriver || !(await wasPassenger(riderId))) {
      return res
        .status(403)
        .json({ message: "You can only review people you shared this ride with" });
    }

    // Check for duplicate review
    const existingReview = await Review.findOne({
      reviewer: req.user._id,
      ride: rideId,
    });

    if (existingReview) {
      return res
        .status(400)
        .json({ message: "You have already reviewed this ride" });
    }

    const review = await Review.create({
      reviewer: req.user._id,
      reviewee: revieweeId,
      ride: rideId,
      rating: ratingNumber,
      comment,
    });

    // Update the reviewee's average rating
    const allReviews = await Review.find({ reviewee: revieweeId });
    const avgRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await User.findByIdAndUpdate(revieweeId, {
      rating: Math.round(avgRating * 10) / 10,
    });

    const populatedReview = await Review.findById(review._id)
      .populate("reviewer", "name")
      .populate("reviewee", "name");

    res.status(201).json(populatedReview);
  } catch (error) {
    console.error("Create Review Error:", error);
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "You have already reviewed this ride" });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    res.status(500).json({ message: "Server error creating review" });
  }
};

// @desc    Get reviews for a user
// @route   GET /api/reviews/:userId
// @access  Public
const getReviewsForUser = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.userId)) {
      return res.json({ reviews: [], averageRating: 0, reviewCount: 0 });
    }

    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate("reviewer", "name avatarVersion")
      .sort({ createdAt: -1 })
      .limit(50);

    // Calculate average rating
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating =
      reviews.length > 0
        ? Math.round((totalRating / reviews.length) * 10) / 10
        : 0;

    res.json({
      reviews,
      averageRating,
      reviewCount: reviews.length,
    });
  } catch (error) {
    console.error("Get Reviews Error:", error);
    res.status(500).json({ message: "Server error fetching reviews" });
  }
};

// @desc    Ride ids the logged-in user has already reviewed
// @route   GET /api/reviews/given
// @access  Private
const getGivenReviews = async (req, res) => {
  try {
    const rideIds = await Review.find({ reviewer: req.user._id }).distinct("ride");
    res.json(rideIds);
  } catch (error) {
    console.error("Get Given Reviews Error:", error);
    res.status(500).json({ message: "Server error fetching reviews" });
  }
};

module.exports = { createReview, getReviewsForUser, getGivenReviews };
