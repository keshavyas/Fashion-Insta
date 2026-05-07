const { generateAvatar } = require("../services/avatarService");

const createAvatar = async (req, res) => {
  try {
    const { userImage } = req.body;
    if (!userImage) {
      return res.status(400).json({ message: "User image is required" });
    }
    
    const avatarUrl = await generateAvatar(userImage);
    
    res.json({ success: true, avatarUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: "Avatar generation failed", error: error.message });
  }
};

module.exports = { createAvatar };
