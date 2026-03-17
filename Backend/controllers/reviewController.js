const Review = require("../models/Review");
const User = require("../models/User");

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

    if (revieweeId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot review yourself" });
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
      rating,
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
    res.status(500).json({ message: "Server error creating review" });
  }
};

// @desc    Get reviews for a user
// @route   GET /api/reviews/:userId
// @access  Public
const getReviewsForUser = async (req, res) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate("reviewer", "name")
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

module.exports = { createReview, getReviewsForUser };
