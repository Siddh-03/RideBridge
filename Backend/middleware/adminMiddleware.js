// Backend/middleware/adminMiddleware.js

const adminProtect = (req, res, next) => {
  // req.user is set by the 'protect' middleware (authMiddleware.js)
  if (!req.user) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  if (req.user.userType !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

module.exports = { adminProtect };
