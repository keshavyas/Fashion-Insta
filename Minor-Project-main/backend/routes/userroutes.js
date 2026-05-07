const express = require("express");
const router = express.Router();
const multer = require("multer");

const {
  createUser,
  loginUser,
  getUsers,
  getUserProfile,
} = require("../controllers/userController");
const { 
  updateProfile, 
  uploadProfileImage, 
  removeProfileImage 
} = require("../controllers/profileController");
const { protect } = require("../middleware/authMiddleware");

// Multer config for image upload
const storage = multer.memoryStorage();
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed."), false);
  }
};
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

router.post("/", createUser);
router.post("/login", loginUser);
router.get("/profile", protect, getUserProfile);
router.put("/profile", protect, updateProfile);

// Profile Image Routes
router.post("/profile-image", protect, upload.single("image"), uploadProfileImage);
router.delete("/profile-image", protect, removeProfileImage);

router.get("/", protect, getUsers);

module.exports = router;