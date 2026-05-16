const express = require("express");
const router = express.Router();
const multer = require("multer");
const { protect } = require("../middleware/authMiddleware");
const { generate3DTryOn } = require("../controllers/tryon3DController");

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post(
  "/3d-tryon",
  protect,
  upload.fields([
    { name: "personImage", maxCount: 1 },
    { name: "clothImage", maxCount: 1 },
  ]),
  generate3DTryOn
);

module.exports = router;
