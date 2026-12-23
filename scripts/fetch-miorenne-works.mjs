import { writeFileSync } from "fs";

const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const MIORENNE_IDS = [
  "work-mwkexjgq-wffrgz", // 카시안
  "work-mwkfuqs9-hq2ln5", // 선우현
  "work-mwkcur3u-brheit",  // 유진혁
  "work-mwkdxn5a-4830i2", // 루시안
  "work-mwkffa72-gv2i0k", // 강태준
  "work-mwlm9v19-sufka6", // 서진우
  "work-mwlsas09-jv87fz", // 에르시온
  "work-mwk5wnr5-5vbjby", // 권태하
];

const res = await fetch(
  `${SUPABASE_URL}/rest/v1/works?id=in.(${MIORENNE_IDS.join(",")})&select=id,data`,
  {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  }
);

const rows = await res.json();
if (!Array.isArray(rows)) {
  console.error("Error:", rows);
  process.exit(1);
}

console.log(`Fetched ${rows.length} works`);

// work 객체 재구성
const works = rows.map((r) => {
  const w = r.data || {};
  return { ...w, id: r.id, isOfficial: true, createdByMe: false };
});

// official.ts 생성
const lines = [
  `import type { Work } from "./store";`,
  ``,
  `/** Built-in works for Miorenne - 19+ only */`,
  ``,
  `export const OFFICIAL_WORKS: Work[] = ${JSON.stringify(works, null, 2)};`,
  ``,
  `export const DRAFT_WORKS: Work[] = [];`,
];

writeFileSync("src/lib/official.ts", lines.join("\n"), "utf8");
console.log("Done: official.ts updated");
