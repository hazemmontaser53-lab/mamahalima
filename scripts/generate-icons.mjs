import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "logo2.jpg");
const ICONS_DIR = path.join(ROOT, "public", "icons");
const IMAGES_DIR = path.join(ROOT, "public", "images");

async function main() {
  if (!fs.existsSync(SOURCE)) {
    throw new Error(`Missing source logo at ${SOURCE}`);
  }

  fs.mkdirSync(ICONS_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  // Sample exact edge pixel color from the original logo so maskable padding blends seamlessly
  const { data: cornerPixel } = await sharp(SOURCE)
    .extract({ left: 2, top: 2, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bgColor = {
    r: cornerPixel[0],
    g: cornerPixel[1],
    b: cornerPixel[2],
    alpha: 1,
  };
  console.log("Sampled logo background RGB:", bgColor);

  const meta = await sharp(SOURCE).metadata();
  const minDim = Math.min(meta.width ?? 1024, meta.height ?? 1024);
  const left = Math.floor(((meta.width ?? minDim) - minDim) / 2);
  const top = Math.floor(((meta.height ?? minDim) - minDim) / 2);

  // Extract centered square preserving full emblem and calligraphy without altering content
  const squareBase = sharp(SOURCE).extract({
    left,
    top,
    width: minDim,
    height: minDim,
  });

  // High quality web copy & compact header avatar
  await squareBase
    .clone()
    .resize(512, 512, { kernel: "lanczos3" })
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(path.join(IMAGES_DIR, "mama-halima-logo.jpg"));

  await squareBase
    .clone()
    .resize(256, 256, { kernel: "lanczos3" })
    .webp({ quality: 92 })
    .toFile(path.join(IMAGES_DIR, "mama-halima-logo.webp"));

  // Standard PWA / favicon / Apple Touch icon sizes
  const sizes = [16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 384, 512];
  for (const size of sizes) {
    await squareBase
      .clone()
      .resize(size, size, { kernel: "lanczos3" })
      .png({ compressionLevel: 9 })
      .toFile(path.join(ICONS_DIR, `icon-${size}x${size}.png`));
  }

  // Dedicated Apple Touch Icon (180x180 opaque PNG)
  await squareBase
    .clone()
    .resize(180, 180, { kernel: "lanczos3" })
    .flatten({ background: bgColor })
    .png({ compressionLevel: 9 })
    .toFile(path.join(ICONS_DIR, "apple-touch-icon.png"));

  // Maskable icons with 10% safe-zone padding on every side so Android adaptive masks never clip the gold frame or text
  for (const size of [192, 512]) {
    const inner = Math.round(size * 0.8);
    const innerBuf = await squareBase
      .clone()
      .resize(inner, inner, { kernel: "lanczos3" })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: bgColor,
      },
    })
      .composite([{ input: innerBuf, gravity: "center" }])
      .png({ compressionLevel: 9 })
      .toFile(path.join(ICONS_DIR, `icon-maskable-${size}x${size}.png`));
  }

  // Copy 32x32 favicon to public/favicon.png
  await squareBase
    .clone()
    .resize(32, 32, { kernel: "lanczos3" })
    .png()
    .toFile(path.join(ROOT, "public", "favicon.png"));

  console.log("Generated all PWA icons and optimized logo assets from logo.jpg.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
