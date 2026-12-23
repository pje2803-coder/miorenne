import { OFFICIAL_WORKS } from "../src/lib/official.js";

const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY ?? "";

async function upload() {
  let ok = 0, fail = 0;
  for (const work of OFFICIAL_WORKS) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/works`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        id: work.id,
        user_id: null,
        title: work.title ?? "",
        description: work.description ?? "",
        cover_image: work.coverImage ?? null,
        is_public: true,
        data: work,
        updated_at: new Date().toISOString(),
      }),
    });
    if (res.ok || res.status === 201) {
      ok++;
      console.log("OK:", work.id);
    } else {
      fail++;
      console.log("FAIL:", work.id, res.status, await res.text());
    }
  }
  console.log(`\nDone: ${ok} ok, ${fail} fail`);
}

upload();