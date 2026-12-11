const express = require("express");
const router = express.Router();
const {
  createReview,
  getReviewsForUser,
  getGivenReviews,
} = require("../controllers/reviewController");
const { protect } = require("../middleware/authMiddleware");

// @route   POST /api/reviews
// @desc    Create a review for a ride
router.post("/", protect, createReview);

// @route   GET /api/reviews/given
// @desc    Ride ids the logged-in user has reviewed
router.get("/given", protect, getGivenReviews);

// @route   GET /api/reviews/:userId
// @desc    Get all reviews for a user
router.get("/:userId", getReviewsForUser);

module.exports = router;
