import { readFileSync, writeFileSync } from "fs";

const PUBLIC_ORDER = [
  "work-mx2tz8fp-8yj55c",   // 설하온      → 1
  "work-mwt0b0o5-935job",   // 에르빈 아르덴 → 2
  "work-mwkass1q-zzhf1j",   // 백서진      → 3
  "work-mwsvjt5u-podzd1",   // 하태유      → 4
  "work-mwsvwzha-pusxgn",   // 차민재      → 5
  "work-mwkaykgz-p7987f",   // 문세준      → 6
  "work-mwsw2eua-jjopar",   // 루카스      → 7
  "work-mwsvr61a-517bvu",   // 한결        → 8
];

const path = "src/lib/seed-works.ts";
let src = readFileSync(path, "utf8");

// Extract all work IDs
const allIds = [...src.matchAll(/"id":\s*"([^"]+)"/g)].map(m => m[1]);
console.log(`Total works: ${allIds.length}`);

for (const id of allIds) {
  const isPublic = PUBLIC_ORDER.includes(id);
  const order = PUBLIC_ORDER.indexOf(id) + 1; // 0 if not found → -1+1=0

  // Set isPrivate
  // Pattern: find the work block that contains this id and set/add isPrivate
  // We'll do a targeted replacement per field
  src = src.replace(
    new RegExp(`("id":\\s*"${id}"[\\s\\S]*?"isPrivate":\\s*)(true|false)`),
    `$1${isPublic ? "false" : "true"}`
  );

  // If isPrivate not found in block, insert after id line
  if (!src.match(new RegExp(`"id":\\s*"${id}"[\\s\\S]{0,500}"isPrivate"`))) {
    src = src.replace(
      new RegExp(`("id":\\s*"${id}",)`),
      `$1\n    "isPrivate": ${isPublic ? "false" : "true"},`
    );
  }

  // Set displayOrder for public works
  if (isPublic) {
    if (src.match(new RegExp(`"id":\\s*"${id}"[\\s\\S]{0,500}"displayOrder"`))) {
      src = src.replace(
        new RegExp(`("id":\\s*"${id}"[\\s\\S]*?"displayOrder":\\s*)\\d+`),
        `$1${order}`
      );
    } else {
      src = src.replace(
        new RegExp(`("id":\\s*"${id}",)`),
        `$1\n    "displayOrder": ${order},`
      );
    }
  }
}

writeFileSync(path, src, "utf8");
console.log("Done! Public works with order:", PUBLIC_ORDER.length);
console.log("Private works:", allIds.length - PUBLIC_ORDER.length);
