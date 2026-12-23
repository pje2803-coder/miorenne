/**
 * Upload non-public works from official.ts to Supabase (service role).
 * Run: npx tsx scripts/upload-draft-works.ts
 */
import { OFFICIAL_WORKS } from "../src/lib/official";

const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;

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

const draftWorks = OFFICIAL_WORKS.filter(w => !PUBLIC_IDS.has(w.id));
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
      description: (work as any).tagline ?? "",
      cover_image: (work as any).bannerImage ?? null,
      is_public: false,
      data: work,
      updated_at: new Date().toISOString(),
    }),
  });
  if (res.status === 200 || res.status === 201) {
    console.log(`✓ ${work.id} - ${work.title}`);
  } else {
    const err = await res.text();
    console.error(`✗ ${work.id}: ${res.status} ${err}`);
  }
}
console.log("Done.");
