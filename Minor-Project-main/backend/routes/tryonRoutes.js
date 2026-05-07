const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { generateTryOn, generate3DModel } = require("../controllers/tryonController");

// Use the existing Replicate try-on logic
router.post("/", protect, generateTryOn);

// New endpoint for 2D to 3D Generation
router.post("/generate-3d", protect, generate3DModel);

module.exports = router;
