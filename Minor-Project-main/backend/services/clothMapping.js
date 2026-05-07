const CLOTH_MAPPING = {
  // Mapping of Product Tags/Keywords to 3D Models
  "t-shirt": "/models/tshirt.glb",
  "shirt": "/models/shirt.glb",
  "jacket": "/models/jacket.glb",
  "pants": "/models/pants.glb",
  "jeans": "/models/pants.glb",
  "trouser": "/models/pants.glb",
  "default": "/models/tshirt.glb",
};

const getClothModelForProduct = (productTitle, tags) => {
  const searchableText = `${productTitle} ${tags ? tags.join(" ") : ""}`.toLowerCase();
  
  if (searchableText.includes("jacket") || searchableText.includes("coat")) return CLOTH_MAPPING["jacket"];
  if (searchableText.includes("shirt") && !searchableText.includes("t-shirt")) return CLOTH_MAPPING["shirt"];
  if (searchableText.includes("pants") || searchableText.includes("jeans") || searchableText.includes("trouser")) return CLOTH_MAPPING["pants"];
  
  return CLOTH_MAPPING["default"];
};

module.exports = {
  getClothModelForProduct,
};
