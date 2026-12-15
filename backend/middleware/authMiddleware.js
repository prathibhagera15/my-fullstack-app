const jwt = require("jsonwebtoken");
const User = require("../models/user");

// Verify whether the user is logged in.
const verifyToken = async (req, res, next) => {
  try {
    // Read the Authorization header.
    const authHeader = req.headers.authorization;

    // Check whether the token is provided.
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. Token is required.",
      });
    }

    // Extract token after the word Bearer.
    const token = authHeader.split(" ")[1];

    // Verify token using the secret key.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user in MongoDB.
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    // Attach the current user to the request.
    req.user = user;

    // Continue to the next middleware or controller.
    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

// Check whether the logged-in user is an Admin.
const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

module.exports = {
  verifyToken,
  verifyAdmin,
};
