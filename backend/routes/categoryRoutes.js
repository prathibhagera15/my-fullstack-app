const express = require("express");
const router = express.Router();

// Import category controller functions.
const {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");

// Import authentication middleware.
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

// PUBLIC ROUTES
// All users can view active categories.
router.get("/", getCategories);
router.get("/:id", getCategoryById);

// ADMIN-ONLY ROUTES
// Both token verification and Admin authorization are required.
router.post("/", verifyToken, verifyAdmin, createCategory);
router.put("/:id", verifyToken, verifyAdmin, updateCategory);
router.delete("/:id", verifyToken, verifyAdmin, deleteCategory);

module.exports = router;
