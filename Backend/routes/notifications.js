const express = require("express");
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllRead,
  getUnreadCount,
  deleteNotification,
} = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

// @route   GET /api/notifications
router.get("/", protect, getNotifications);

// @route   GET /api/notifications/unread-count
router.get("/unread-count", protect, getUnreadCount);

// @route   PUT /api/notifications/read-all
router.put("/read-all", protect, markAllRead);

// @route   PUT /api/notifications/:id/read
router.put("/:id/read", protect, markAsRead);

// @route   DELETE /api/notifications/:id
router.delete("/:id", protect, deleteNotification);

module.exports = router;
