import { readFileSync } from "fs";
const c = readFileSync("src/lib/seed-works.ts", "utf8");

const blocks = c.split(/(?=\s*\{[\s\S]*?"id":\s*"work-)/);
for (const block of blocks) {
  const id = block.match(/"id":\s*"([^"]+)"/)?.[1];
  const name = block.match(/"characterName":\s*"([^"]+)"/)?.[1];
  const priv = block.match(/"isPrivate":\s*(true|false)/)?.[1];
  const order = block.match(/"displayOrder":\s*(\d+)/)?.[1];
  if (id) console.log(priv === "false" ? "✅ 공개" : "🔒 비공개", `order:${order ?? "-"}`, name, id);
}
