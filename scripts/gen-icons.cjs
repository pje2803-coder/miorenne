const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const src = "C:/Users/User/Documents/rosebound-romance-realms/public/icon-512.png";
const androidBase = "C:/Users/User/Documents/rosebound-romance-realms/android/app/src/main/res";

// Android mipmap sizes
const sizes = [
  { dir: "mipmap-ldpi",    size: 36 },
  { dir: "mipmap-mdpi",    size: 48 },
  { dir: "mipmap-hdpi",    size: 72 },
  { dir: "mipmap-xhdpi",   size: 96 },
  { dir: "mipmap-xxhdpi",  size: 144 },
  { dir: "mipmap-xxxhdpi", size: 192 },
];

async function run() {
  // First make a square 1024x1024 version with background
  const squareBase = await sharp(src)
    .resize(900, 900, { fit: "contain", background: { r: 235, g: 240, b: 255, alpha: 1 } })
    .extend({ top: 62, bottom: 62, left: 62, right: 62, background: { r: 235, g: 240, b: 255, alpha: 1 } })
    .png()
    .toBuffer();

  for (const { dir, size } of sizes) {
    const outDir = path.join(androidBase, dir);
    fs.mkdirSync(outDir, { recursive: true });
    await sharp(squareBase).resize(size, size).png().toFile(path.join(outDir, "ic_launcher.png"));
    await sharp(squareBase).resize(size, size).png().toFile(path.join(outDir, "ic_launcher_round.png"));
    console.log(`${dir}: ${size}x${size} done`);
  }
  // Also update public icons
  await sharp(squareBase).resize(192, 192).png().toFile("C:/Users/User/Documents/rosebound-romance-realms/public/icon-192.png");
  await sharp(squareBase).resize(512, 512).png().toFile("C:/Users/User/Documents/rosebound-romance-realms/public/icon-512.png");
  console.log("public icons updated");
}
run().catch(console.error);