
const express = require("express");
const router = express.Router();

const {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
} = require("../controllers/serviceController");

const {
  verifyToken,
  verifyAdmin,
} = require("../middleware/authMiddleware");

// Public APIs - customers can view services
router.get("/", getServices);
router.get("/:id", getServiceById);

// Admin-only APIs - manage services
router.post("/", verifyToken, verifyAdmin, createService);
router.put("/:id", verifyToken, verifyAdmin, updateService);
router.delete("/:id", verifyToken, verifyAdmin, deleteService);

module.exports = router;
