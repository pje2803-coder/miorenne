const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const src = "C:/Users/User/Documents/rosebound-romance-realms/public/icon-512.png";
const androidBase = "C:/Users/User/Documents/rosebound-romance-realms/android/app/src/main/res";
const bg = { r: 20, g: 12, b: 14, alpha: 1 }; // #140c0e

// Splash: 2048x2048 canvas, icon centered at 400px
async function makeSplash(w, h) {
  const iconSize = Math.min(w, h) * 0.35;
  const icon = await sharp(src).resize(Math.round(iconSize), Math.round(iconSize), { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp({ create: { width: w, height: h, channels: 4, background: bg } })
    .composite([{ input: icon, gravity: "centre" }])
    .png()
    .toBuffer();
}

const splashDirs = [
  { dir: "drawable",                   w: 480,  h: 800  },
  { dir: "drawable-night",             w: 480,  h: 800  },
  { dir: "drawable-land-hdpi",         w: 800,  h: 480  },
  { dir: "drawable-land-ldpi",         w: 320,  h: 240  },
  { dir: "drawable-land-mdpi",         w: 480,  h: 320  },
  { dir: "drawable-land-night-hdpi",   w: 800,  h: 480  },
  { dir: "drawable-land-night-ldpi",   w: 320,  h: 240  },
  { dir: "drawable-land-night-mdpi",   w: 480,  h: 320  },
  { dir: "drawable-land-night-xhdpi",  w: 960,  h: 640  },
  { dir: "drawable-land-night-xxhdpi", w: 1280, h: 960  },
  { dir: "drawable-land-night-xxxhdpi",w: 1600, h: 960  },
  { dir: "drawable-land-xhdpi",        w: 960,  h: 640  },
  { dir: "drawable-land-xxhdpi",       w: 1280, h: 960  },
  { dir: "drawable-land-xxxhdpi",      w: 1600, h: 960  },
  { dir: "drawable-port-hdpi",         w: 480,  h: 800  },
  { dir: "drawable-port-ldpi",         w: 240,  h: 320  },
  { dir: "drawable-port-mdpi",         w: 320,  h: 480  },
  { dir: "drawable-port-night-hdpi",   w: 480,  h: 800  },
  { dir: "drawable-port-night-ldpi",   w: 240,  h: 320  },
  { dir: "drawable-port-night-mdpi",   w: 320,  h: 480  },
  { dir: "drawable-port-night-xhdpi",  w: 640,  h: 960  },
  { dir: "drawable-port-night-xxhdpi", w: 960,  h: 1280 },
  { dir: "drawable-port-night-xxxhdpi",w: 960,  h: 1600 },
  { dir: "drawable-port-xhdpi",        w: 640,  h: 960  },
  { dir: "drawable-port-xxhdpi",       w: 960,  h: 1280 },
  { dir: "drawable-port-xxxhdpi",      w: 960,  h: 1600 },
];

async function run() {
  for (const { dir, w, h } of splashDirs) {
    const outDir = path.join(androidBase, dir);
    fs.mkdirSync(outDir, { recursive: true });
    const buf = await makeSplash(w, h);
    await sharp(buf).toFile(path.join(outDir, "splash.png"));
  }
  console.log("All splash images done");
}
run().catch(console.error);