const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const cloudinary = require("../config/cloudinary");
const { v4: uuidv4 } = require("uuid");

const generate3DTryOn = async (req, res) => {
  try {
    if (!req.files || !req.files.personImage || !req.files.clothImage) {
      return res.status(400).json({ message: "Both personImage and clothImage are required." });
    }

    const personFile = req.files.personImage[0];
    const clothFile = req.files.clothImage[0];

    const tempDir = path.join(process.cwd(), "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const personId = uuidv4();
    const personPath = path.join(tempDir, `${personId}_person.jpg`);
    const clothPath = path.join(tempDir, `${personId}_cloth.png`);
    const outputPath = path.join(tempDir, `${personId}_output.jpg`);
    const logPath = path.join(tempDir, `${personId}_log.txt`);

    fs.writeFileSync(personPath, personFile.buffer);
    fs.writeFileSync(clothPath, clothFile.buffer);

    const pythonScript = path.join(process.cwd(), "vton_processor.py");
    const command = `python "${pythonScript}" "${personPath}" "${clothPath}" "${outputPath}"`;

    exec(command, async (error, stdout, stderr) => {
      // Write logs to a file for the assistant to read
      const logContent = `STDOUT: ${stdout}\nSTDERR: ${stderr}\nERROR: ${error ? error.message : "None"}`;
      fs.writeFileSync(logPath, logContent);

      if (error) {
        console.error(`AI Engine Error: ${error.message}`);
        return res.status(500).json({ 
          message: "Failed to process 3D Try-On", 
          details: stderr || stdout || "AI engine crashed",
          logId: personId
        });
      }

      if (!fs.existsSync(outputPath)) {
        return res.status(500).json({ message: "Output image missing.", details: "The AI script finished but didn't save the image." });
      }

      try {
        const result = await cloudinary.uploader.upload(outputPath, {
          folder: "3d_tryon_results",
        });

        // Cleanup
        fs.unlinkSync(personPath);
        fs.unlinkSync(clothPath);
        fs.unlinkSync(outputPath);
        // Keep logPath for a bit so assistant can check it? No, better to read it now if I can.
        
        res.json({
          success: true,
          generatedImage: result.secure_url,
        });
      } catch (uploadError) {
        res.status(500).json({ message: "Cloudinary upload failed" });
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { generate3DTryOn };
