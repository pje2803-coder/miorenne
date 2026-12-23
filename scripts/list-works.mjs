import { readFileSync } from "fs";
const c = readFileSync("src/lib/seed-works.ts", "utf8");
const matches = [...c.matchAll(/"id":\s*"([^"]+)"[\s\S]*?"characterName":\s*"([^"]+)"/g)];
matches.forEach((m, i) => console.log(i + 1, m[1], "|", m[2]));
