import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIR = path.join(process.cwd(), "public", "splash");
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".png"));

let totalBefore = 0;
let totalAfter = 0;
for (const file of files) {
  const full = path.join(DIR, file);
  const before = fs.statSync(full).size;
  totalBefore += before;

  const buf = await sharp(full)
    .png({ compressionLevel: 9, palette: true, quality: 92, effort: 8 })
    .toBuffer();

  if (buf.length < before) {
    fs.writeFileSync(full, buf);
    totalAfter += buf.length;
  } else {
    totalAfter += before;
  }
}

console.log(
  `Optimized ${files.length} splash PNGs: ${(totalBefore / 1024 / 1024).toFixed(2)} MB -> ${(totalAfter / 1024 / 1024).toFixed(2)} MB`
);
