const Replicate = require("replicate");
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

async function main() {
  try {
    const model = await replicate.models.get("stability-ai/stable-fast-3d");
    console.log("Model:", model.latest_version.id);
  } catch (err) {
    console.error(err);
  }
}
main();
