const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxzdWF0em9heGN2YWx6bHdlaGZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczMDE1NzUsImV4cCI6MjExMjg3NzU3NX0.ZS4ZlLHN6lT2GkAMEFeAIvm8TlUhblTyqmdLsLe4bOg";

function headers(token?: string) {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
  };
  return h;
}

export type SupabaseUser = {
  id: string;
  email: string;
  user_metadata: { nickname?: string };
};

export type AuthResult =
  | { user: SupabaseUser; session: { access_token: string }; error: null }
  | { user: null; session: null; error: string };

export async function supabaseSignUp(
  email: string,
  password: string,
  nickname: string
): Promise<AuthResult> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, password, data: { nickname } }),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    return { user: null, session: null, error: data.error_description ?? data.msg ?? "가입 실패" };
  }
  return { user: data.user, session: data.session, error: null };
}

export async function supabaseSignIn(
  email: string,
  password: string
): Promise<AuthResult> {
  const res = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ email, password }),
    }
  );
  const data = await res.json();
  if (!res.ok || data.error) {
    return { user: null, session: null, error: data.error_description ?? data.msg ?? "로그인 실패" };
  }
  return { user: data.user, session: { access_token: data.access_token }, error: null };
}

export async function supabaseSignOut(token: string): Promise<void> {
  await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
    method: "POST",
    headers: headers(token),
  });
}

export async function supabaseOAuthSignIn(provider: "kakao" | "google"): Promise<void> {
  const redirectTo = `${window.location.origin}/auth/callback`;
  const url = `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}`;
  window.location.href = url;
}

export async function supabaseExchangeCode(code: string): Promise<AuthResult> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ auth_code: code }),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    return { user: null, session: null, error: data.error_description ?? data.msg ?? "로그인 실패" };
  }
  return { user: data.user, session: { access_token: data.access_token }, error: null };
}

const SESSION_KEY = "bluerose.supabase.session";

export function saveSession(token: string, user: SupabaseUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
}

export function loadSession(): { token: string; user: SupabaseUser } | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ── Works ────────────────────────────────────────────────────────────────────

export async function supabaseUpsertWork(
  work: { id: string; isPrivate?: boolean; [key: string]: unknown },
  token: string,
  userId: string
): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/works`, {
    method: "POST",
    headers: {
      ...headers(token),
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: work.id,
      user_id: userId || null,
      title: (work.title as string) ?? "",
      description: (work.description as string) ?? "",
      cover_image: (work.coverImage as string) ?? null,
      is_public: !work.isPrivate,
      data: work,
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function supabaseDeleteWork(id: string, token: string): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/works?id=eq.${id}`, {
    method: "DELETE",
    headers: headers(token),
  });
}

export async function supabaseFetchPublicWorks(): Promise<unknown[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/works?is_public=eq.true&order=created_at.desc`,
    { headers: headers() }
  );
  if (!res.ok) return [];
  return res.json();
}

export async function supabaseFetchLikes(workIds: string[]): Promise<Record<string, { like_count: number; liked_by: string[] }>> {
  if (workIds.length === 0) return {};
  const ids = workIds.map((id) => `"${id}"`).join(",");
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/likes?work_id=in.(${ids})&select=work_id,user_id`,
    { headers: headers() }
  );
  if (!res.ok) return {};
  const rows: { work_id: string; user_id: string }[] = await res.json();
  const map: Record<string, { like_count: number; liked_by: string[] }> = {};
  for (const row of rows) {
    if (!map[row.work_id]) map[row.work_id] = { like_count: 0, liked_by: [] };
    map[row.work_id].like_count++;
    map[row.work_id].liked_by.push(row.user_id);
  }
  return map;
}

export async function supabaseToggleLike(
  workId: string,
  userId: string,
  token: string,
  currentLikedBy: string[],
  _currentCount: number
): Promise<{ like_count: number; liked_by: string[] }> {
  const alreadyLiked = currentLikedBy.includes(userId);
  if (alreadyLiked) {
    await fetch(`${SUPABASE_URL}/rest/v1/likes?work_id=eq.${workId}&user_id=eq.${userId}`, {
      method: "DELETE",
      headers: headers(token),
    });
    const newLikedBy = currentLikedBy.filter((id) => id !== userId);
    return { like_count: newLikedBy.length, liked_by: newLikedBy };
  } else {
    await fetch(`${SUPABASE_URL}/rest/v1/likes`, {
      method: "POST",
      headers: { ...headers(token), Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify({ work_id: workId, user_id: userId }),
    });
    const newLikedBy = [...currentLikedBy, userId];
    return { like_count: newLikedBy.length, liked_by: newLikedBy };
  }
}

export async function supabaseFetchDraftWorks(token: string): Promise<import("./store").Work[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/works?is_public=eq.false&select=*`,
    { headers: headers(token) }
  );
  if (!res.ok) return [];
  const rows: Record<string, unknown>[] = await res.json();
  return rows.map((r) => ({
    ...(r.data as object),
    id: r.id as string,
    isPrivate: true,
    isOfficial: false,
    createdByMe: false,
  })) as import("./store").Work[];
}

export async function supabaseEmailSignUp(email: string, password: string): Promise<{ user?: { id: string; email: string }; error?: string }> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.msg ?? data.message ?? "회원가입 실패" };
  return { user: { id: data.id ?? data.user?.id, email: data.email ?? data.user?.email } };
}

export async function supabaseEmailSignIn(email: string, password: string): Promise<{ token?: string; user?: { id: string; email: string }; error?: string }> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error_description ?? data.message ?? "로그인 실패" };
  return { token: data.access_token, user: { id: data.user?.id, email: data.user?.email } };
}