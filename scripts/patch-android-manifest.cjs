/**
 * Patches android/app/src/main/AndroidManifest.xml
 * to add the Google AdMob test App ID meta-data tag.
 *
 * Run AFTER: npx cap add android
 * Usage: node scripts/patch-android-manifest.cjs
 */
const fs = require("fs");
const path = require("path");

const MANIFEST_PATH = path.resolve(
  __dirname,
  "../android/app/src/main/AndroidManifest.xml"
);

const ADMOB_META = `        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="ca-app-pub-7340241068567074~7037530993" />`;

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error("❌  AndroidManifest.xml not found. Run: npx cap add android  first.");
  process.exit(1);
}

let content = fs.readFileSync(MANIFEST_PATH, "utf8");

if (content.includes("com.google.android.gms.ads.APPLICATION_ID")) {
  console.log("✅  AdMob meta-data already present. Nothing to do.");
  process.exit(0);
}

// Insert before </application>
content = content.replace("</application>", `${ADMOB_META}\n    </application>`);
fs.writeFileSync(MANIFEST_PATH, content, "utf8");
console.log("✅  AdMob APPLICATION_ID added to AndroidManifest.xml");
