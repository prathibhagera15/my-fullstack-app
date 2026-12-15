const express = require("express");

const {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Create user
router.post("/", createUser);

// Get all users
router.get("/", getUsers);

// Get user by ID (Admin only)
router.get("/:id", verifyToken, verifyAdmin, getUserById);

// Update user
router.put("/:id", updateUser);

// Delete user
router.delete("/:id", deleteUser);

module.exports = router;
