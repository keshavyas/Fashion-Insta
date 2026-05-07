const User = require("../models/User");
const bcrypt = require("bcryptjs");
const cloudinary = require("../config/cloudinary");
const sharp = require("sharp");

// Update User Profile
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update allowed fields
    const { name, email, stylePreference, fitPreference, password } = req.body;

    if (name) user.name = name;
    if (email) user.email = email;
    if (stylePreference) user.stylePreference = stylePreference;
    if (fitPreference) user.fitPreference = fitPreference;

    // If password is provided and different, it will be hashed by the pre-save hook
    if (password && password.length >= 8) {
      user.password = password;
    }

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      username: updatedUser.username,
      mobileNo: updatedUser.mobileNo,
      email: updatedUser.email,
      name: updatedUser.name,
      stylePreference: updatedUser.stylePreference,
      fitPreference: updatedUser.fitPreference,
      styleLevel: updatedUser.styleLevel,
      uploadsCount: updatedUser.uploadsCount,
      profileImage: updatedUser.profileImage,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Upload Profile Image
const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image provided" });
    }

    let imageBuffer = req.file.buffer;
    try {
      imageBuffer = await sharp(req.file.buffer)
        .resize(500, 500, { fit: "cover" })
        .jpeg({ quality: 90 })
        .toBuffer();
    } catch (compressErr) {
      console.warn("Image compression skipped:", compressErr.message);
    }

    const b64 = Buffer.from(imageBuffer).toString("base64");
    const dataURI = "data:image/jpeg;base64," + b64;

    const cldRes = await cloudinary.uploader.upload(dataURI, {
      folder: "avatars",
      resource_type: "image",
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profileImage: cldRes.secure_url },
      { new: true }
    );

    res.json({
      success: true,
      profileImage: user.profileImage,
    });
  } catch (error) {
    console.error("Profile Image Upload Error:", error);
    res.status(500).json({ message: "Upload failed", error: error.message });
  }
};

// Remove Profile Image
const removeProfileImage = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profileImage: "" },
      { new: true }
    );

    res.json({
      success: true,
      profileImage: user.profileImage,
    });
  } catch (error) {
    console.error("Remove Profile Image Error:", error);
    res.status(500).json({ message: "Failed to remove image", error: error.message });
  }
};

module.exports = { updateProfile, uploadProfileImage, removeProfileImage };
