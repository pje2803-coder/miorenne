/**
 * Upload non-public works from official.ts to Supabase (service role).
 * Run once: node scripts/upload-draft-works.mjs
 */
import { readFileSync } from "fs";
import { createRequire } from "module";
import { pathToFileURL } from "url";
import path from "path";

const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SERVICE_KEY) {
  console.error("SUPABASE_SERVICE_KEY env var required");
  process.exit(1);
}

const PUBLIC_IDS = new Set([
  "work-mx2tz8fp-8yj55c",
  "work-mwt0b0o5-935job",
  "work-mwkass1q-zzhf1j",
  "work-mwsw2eua-jjopar",
  "work-mwsvwzha-pusxgn",
  "work-mwkaykgz-p7987f",
  "work-mwsvjt5u-podzd1",
  "work-mwsvr61a-517bvu",
]);

// Read and eval official.ts via a small trick — extract the array as JSON
// We use tsx/esbuild via npx to transpile on the fly
import { execSync } from "child_process";

const result = execSync(
  `npx tsx --eval "import { OFFICIAL_WORKS } from './src/lib/official.ts'; console.log(JSON.stringify(OFFICIAL_WORKS.map(w => ({id:w.id,title:w.title,characterName:w.characterName,avatar:w.avatar,tags:w.tags,tagline:w.tagline,publicInfo:w.publicInfo,greeting:w.greeting,greeting2:w.greeting2,greeting3:w.greeting3,greeting4:w.greeting4,greeting5:w.greeting5,systemPrompt:w.systemPrompt,ageRating:w.ageRating,isPrivate:w.isPrivate,isOfficial:w.isOfficial,createdAt:w.createdAt,createdByMe:w.createdByMe,bannerImage:w.bannerImage,basicImage:w.basicImage,sideCharacterList:w.sideCharacterList,creatorPersonas:w.creatorPersonas,relationshipSpeed:w.relationshipSpeed}))))"`,
  { cwd: path.resolve(".") }
).toString();

const works = JSON.parse(result);
const draftWorks = works.filter(w => !PUBLIC_IDS.has(w.id));

console.log(`Uploading ${draftWorks.length} draft works...`);

for (const work of draftWorks) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/works`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SERVICE_KEY,
      "Authorization": `Bearer ${SERVICE_KEY}`,
      "Prefer": "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: work.id,
      user_id: "00000000-0000-0000-0000-000000000000",
      title: work.title ?? "",
      description: work.tagline ?? "",
      cover_image: work.bannerImage ?? null,
      is_public: false,
      data: work,
      updated_at: new Date().toISOString(),
    }),
  });
  if (res.ok || res.status === 201 || res.status === 200) {
    console.log(`✓ ${work.id} - ${work.title}`);
  } else {
    const err = await res.text();
    console.error(`✗ ${work.id}: ${res.status} ${err}`);
  }
}

console.log("Done.");
