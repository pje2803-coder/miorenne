import { useEffect, useState } from "react";
import type { BannerCrop } from "./banner";
import { normalizeAgeRating } from "./age-rating";
import { DEFAULT_AVATAR } from "./avatars";
import { SAMPLE_WORKS } from "./samples";
import { OFFICIAL_WORKS } from "./official";
import { supabaseFetchDraftWorks } from "./supabase";

const PUBLIC_WORK_IDS = new Set([
  "work-mx2tz8fp-8yj55c",
  "work-mwt0b0o5-935job",
  "work-mwkass1q-zzhf1j",
  "work-mwsw2eua-jjopar",
  "work-mwsvwzha-pusxgn",
  "work-mwkaykgz-p7987f",
  "work-mwsvjt5u-podzd1",
  "work-mwsvr61a-517bvu",
]);
import { SEED_WORKS } from "./seed-works";
import { toast } from "sonner";

export const DEFAULT_MODEL = "openrouter/free";

export type AgeRating = "all" | "15" | "19";

/** Shown in the model dropdown on My page; any other OpenRouter model ID can be typed in. */
export const RECOMMENDED_MODELS = [
  { id: "openrouter/free", label: "자동 선택 — OpenRouter Free (openrouter/free)" },
  { id: DEFAULT_MODEL, label: "① 기본 추천 (안정적/장문) — nvidia/nemotron-3-ultra-550b-a55b:free" },
  { id: "google/gemma-4-31b-it:free", label: "② 감성 문체 (자연스러운 한국어) — google/gemma-4-31b-it:free" },
  { id: "nvidia/nemotron-3.5-super-vl:free", label: "③ 빠른 응답 (가벼운 대화) — nvidia/nemotron-3.5-super-vl:free" },
] as const;

export type SideCharacter = {
  /** Name of the supporting character. */
  name: string;
  /** Role or relationship to the main character. */
  role: string;
  /** Description / personality notes. */
  description: string;
  /** Optional image as Base64 data URL. */
  image?: string;
};

export type Work = {
  id: string;
  title: string;
  characterName: string;
  /** "preset:<key>" or an image data URL */
  avatar: string;
  /** Framing of the avatar in the detail-popup banner; default = top-aligned. */
  bannerCrop?: BannerCrop;
  tagline: string;
  /** First story / opening scene — the first assistant message of every chat. */
  greeting: string;
  /** Additional opening scenes (slot 2-5); each becomes a selectable intro card. */
  greeting2?: string;
  greeting3?: string;
  greeting4?: string;
  greeting5?: string;
  /** Creator-authored ongoing story direction and episodes. */
  episodeBody?: string;
  /** Chapter 1 — story content after the opening (specify start time/date). */
  chapter1?: string;
  /** Chapter 1 start time label (e.g. "도입부 직후 / 다음 날 아침"). */
  chapter1StartsAt?: string;
  /** Chapter 2 content. */
  chapter2?: string;
  /** Chapter 2 start time label. */
  chapter2StartsAt?: string;
  /** Chapter 3 content. */
  chapter3?: string;
  /** Chapter 3 start time label. */
  chapter3StartsAt?: string;
  /** Character info shown to users in the detail popup. */
  publicInfo?: string;
  /** Content rating selected by the creator; older works default to 15+. */
  ageRating?: AgeRating;
  /** Custom age rating prompt/mention set by the creator. */
  customAgeRatingPrompt?: string;
  /** Optional supporting characters as a free-form string (legacy, kept for AI prompt compat). */
  sideCharacters?: string;
  /** Structured list of supporting characters with photos (new format). */
  sideCharacterList?: SideCharacter[];
  /** Keep creator-defined canon fixed unless the user approves a proposed change. */
  plotLocked?: boolean;
  /** User-approved additions to the fixed plot/canon. */
  plotNotes?: string;
  /** Optional protagonist personas suggested by the creator. */
  creatorPersonas?: [CreatorPersona | null, CreatorPersona | null];
  systemPrompt: string;
  tags?: string[];
  isSample?: boolean;
  /** Identifies a built-in work; users may override or delete it locally. */
  /** Custom badge text shown on top-left of explore card instead of default 공식/샘플/내 작품. */
  customBadge?: string;
  isOfficial?: boolean;
  /** Optional basic image for the work (e.g., cover/banner), stored as data URL. */
  basicImage?: string;
  /** Pinned to the top of the explore list. */
  /** Tagged as New release. */
  isNew?: boolean;
  /** Tagged as Recommended. */
  isRecommended?: boolean;
  /** Tagged as Popular. */
  isPopular?: boolean;
  isPinned?: boolean;
  /** If true, hidden from public explore for normal readers, visible only to managers/creators. */
  isPrivate?: boolean;
  /** Custom display order set by admin dragging/reordering. */
  displayOrder?: number;
  createdByMe: boolean;
  createdAt: number;
  /** Moderation status for user-submitted works. Admin submissions skip to APPROVED. */
  status?: "PENDING" | "APPROVED" | "REJECTED";
  /** Reason provided when admin rejects a work. */
  rejectReason?: string;
  /** Set true when a report is filed; hides work from feed and blocks chat access. */
  isReported?: boolean;
  /** Most recent report reason on file. */
  reportReason?: string;
  /** Timestamp when the report was filed. */
  reportedAt?: number;
  /** Admin-only internal memo for moderation notes. Never shown to users. */
  adminMemo?: string;
  /** User's personal memo for this character. Stored locally, never synced. */
  userMemo?: string;
  /** Whether the current user has liked this work. Stored locally. */
  liked?: boolean;
  /** How fast the relationship can develop for this character. Affects affection thresholds. */
  relationshipSpeed?: "slow" | "normal" | "fast";
};

export type CreatorPersona = {
  name: string;
  appearance: string;
  personality: string;
  image?: string;
};

export type UserPersona = CreatorPersona & {
  id: string;
  createdAt: number;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  /** 19금/유해 표현 감지로 블러 처리된 메시지 */
  isBlurred?: boolean;
};

export type Chat = {
  id: string;
  workId: string;
  messages: ChatMessage[];
  updatedAt: number;
  /** "creator:1", "creator:2", "user:<id>", or null for no persona. */
  personaId?: string | null;
  /** Internal affection score (0–100). Never shown directly to users. */
  affection?: number;
  /** Relationship level displayed to the user (1=낯선 사이 … 6=연인). */
  relationshipLevel?: number;
};

export type Settings = {
  apiKey: string;
  /** 관리자 전용 OpenRouter API 키 (관리자가 마이페이지에서 별도 설정). 없으면 apiKey 사용. */
  adminApiKey?: string;
  model: string;
  theme: "dark" | "light";
};

export type AppState = {
  works: Work[];
  deletedIds: string[];
  chats: Record<string, Chat>;
  userPersonas: UserPersona[];
  settings: Settings;
  hydrated: boolean;
};

export const STORAGE_KEYS = {
  works: "miorenne.works.v1",
  chatsV1: "miorenne.chats.v1",
  chats: "miorenne.chats.v2",
  userPersonas: "miorenne.user-personas.v1",
  settings: "miorenne.settings.v1",
  seeded: "miorenne.seeded.v1",
  deletedIds: "miorenne.deleted-work-ids.v1",
  worksOrder: "miorenne.works-order.v1",
} as const;

const DEFAULT_SETTINGS: Settings = { apiKey: "", model: DEFAULT_MODEL, theme: "dark" };

const SERVER_STATE: AppState = {
  works: [],
  deletedIds: [],
  chats: {},
  userPersonas: [],
  settings: DEFAULT_SETTINGS,
  hydrated: false,
};

let state: AppState | null = null;
const listeners = new Set<() => void>();

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const LEGACY_WORK_KEY = /(?:^|[._-])(?:works?|characters?|customcharacters)(?:$|[._-])|rosebound_/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isWorkLike(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const keys = new Set(Object.keys(value).map((key) => key.toLowerCase()));
  const hasName = [
    "title", "worktitle", "work_title", "work_name", "charactername", "character_name", "name", "character",
  ].some((key) => keys.has(key));
  const hasWorkContent = [
    "avatar", "avatar_url", "image", "imageurl", "image_url", "avatarurl", "profileimage",
    "profile_image", "profileimageurl", "profile_image_url", "greeting", "firstmessage",
    "first_message", "systemprompt", "system_prompt", "prompt", "personality", "world",
    "worldview", "background", "worldsetting", "world_setting", "backgroundsetting",
    "background_setting", "tagline", "description", "sidecharacters", "side_characters",
    "subcharacters", "sub_characters", "supportingcharacters", "supporting_characters",
    "plotlocked", "plot_locked", "plotnotes", "plot_notes", "episodebody", "episode_body",
    "episodes", "storybody", "story_body",
  ].some((key) => keys.has(key));
  return hasName && hasWorkContent;
}

function isIdentifiableWork(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const keys = new Set(Object.keys(value).map((key) => key.toLowerCase()));
  const hasId = ["id", "workid", "work_id", "characterid", "character_id"].some((key) => keys.has(key));
  const hasName = ["title", "worktitle", "work_title", "work_name", "charactername", "character_name", "name"]
    .some((key) => keys.has(key));
  return hasId && hasName;
}

function collectLegacyRecords(value: unknown, depth = 0): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.filter((item) => isWorkLike(item) || isIdentifiableWork(item));
  if (!isRecord(value) || depth > 3) return [];
  const direct = Object.values(value).filter((item) => isWorkLike(item) || isIdentifiableWork(item));
  const nested = Object.values(value)
    .filter((child) => Array.isArray(child) || isRecord(child))
    .flatMap((child) => collectLegacyRecords(child, depth + 1));
  return direct.length ? direct : nested;
}

function firstString(record: Record<string, unknown>, ...keys: string[]) {
  const values = new Map(Object.entries(record).map(([key, value]) => [key.toLowerCase(), value]));
  for (const key of keys) {
    const value = values.get(key.toLowerCase());
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}

function hasAnyField(record: Record<string, unknown>, ...keys: string[]) {
  const fields = new Set(Object.keys(record).map((key) => key.toLowerCase()));
  return keys.some((key) => fields.has(key.toLowerCase()));
}

function normalizeLegacyWork(record: Record<string, unknown>, source: string, index: number): Work | null {
  const nestedCharacter = isRecord(record.character) ? record.character : {};
  const characterName =
    firstString(record, "characterName", "character_name", "name", "character") ||
    firstString(nestedCharacter, "name", "characterName", "character_name");
  const title = firstString(record, "title", "workTitle", "work_title", "work_name") || characterName;
  if (!title && !characterName) return null;

  const rawId = record.id ?? record.workId ?? record.work_id ?? record.characterId ?? record.character_id;
  const id = typeof rawId === "string" || typeof rawId === "number"
    ? String(rawId)
    : `legacy-${encodeURIComponent(source)}-${index}`;
  const rawTags = record.tags ?? record.tag;
  const tags = Array.isArray(rawTags)
    ? rawTags.filter((tag): tag is string => typeof tag === "string")
    : typeof rawTags === "string"
      ? rawTags.split(",").map((tag) => tag.trim()).filter(Boolean)
      : [];
  const createdAtValue = record.createdAt ?? record.created_at ?? record.created ?? record.updatedAt;
  const createdAt = typeof createdAtValue === "number"
    ? createdAtValue
    : typeof createdAtValue === "string" && Number.isFinite(Date.parse(createdAtValue))
      ? Date.parse(createdAtValue)
      : index;
  const rawAvatar = firstString(
    record,
    "avatar",
    "avatarUrl",
    "image",
    "imageUrl",
    "profileImage",
    "profileImageUrl",
  ) || firstString(nestedCharacter, "avatar", "avatarUrl", "image", "imageUrl", "profileImageUrl");
  // Only preset refs, data URLs, and valid path/URL forms are usable; anything else (stale,
  // mistyped, or hashed-away asset paths in old localStorage data) falls back to the default
  // avatar so cards never render a broken image.
  const isValidAvatar = (v: string) =>
    v.startsWith("preset:") || v.startsWith("data:") || v.startsWith("/") ||
    v.startsWith("http://") || v.startsWith("https://");
  const avatar = rawAvatar && isValidAvatar(rawAvatar) ? rawAvatar : DEFAULT_AVATAR;
  const greeting = firstString(
    record,
    "greeting",
    "firstMessage",
    "first_message",
    "firstMessageContent",
    "firstGreeting",
    "opening",
    "introduction",
  ) || firstString(nestedCharacter, "greeting", "firstMessage", "first_message");
  const systemPrompt = firstString(
    record,
    "systemPrompt",
    "system_prompt",
    "prompt",
    "personality",
    "characterPrompt",
    "character_prompt",
    "world",
    "worldview",
    "background",
    "backgroundSetting",
    "worldSetting",
    "scenario",
  ) || firstString(nestedCharacter, "systemPrompt", "prompt", "personality", "world", "background");
  const rawCreatorPersonas = Array.isArray(record.creatorPersonas) ? record.creatorPersonas : null;
  const normalizeCreatorPersona = (value: unknown): CreatorPersona | null => {
    if (!isRecord(value)) return null;
    const persona = {
      name: typeof value.name === "string" ? value.name : "",
      appearance: typeof value.appearance === "string" ? value.appearance : "",
      personality: typeof value.personality === "string" ? value.personality : "",
      ...(typeof value.image === "string" ? { image: value.image } : {}),
    };
    return Object.values(persona).some((field) => field.trim()) ? persona : null;
  };

  return {
    ...record,
    id,
    title: title || characterName || "이름 없는 작품",
    characterName: characterName || title || "이름 없는 캐릭터",
    avatar,
    tagline: firstString(record, "tagline", "description", "summary", "intro"),
    greeting,
    episodeBody: firstString(record, "episodeBody", "episode_body", "episodes", "storyBody", "story_body"),
    publicInfo: firstString(record, "publicInfo", "public_info", "characterInfo", "character_info", "info"),
    ageRating: normalizeAgeRating(record.ageRating ?? record.age_rating),
    sideCharacters: firstString(
      record,
      "sideCharacters", "side_characters", "subCharacters", "sub_characters",
      "supportingCharacters", "supporting_characters",
    ),
    sideCharacterList: Array.isArray(record.sideCharacterList)
      ? record.sideCharacterList
          .filter((item): item is Record<string, unknown> => isRecord(item))
          .map((item) => ({
            name: typeof item.name === "string" ? item.name : "",
            role: typeof item.role === "string" ? item.role : "",
            description: typeof item.description === "string" ? item.description : "",
            ...(typeof item.image === "string" ? { image: item.image } : {}),
          }))
      : undefined,
    basicImage: typeof record.basicImage === "string" ? record.basicImage : undefined,
    customBadge: typeof record.customBadge === "string" ? record.customBadge : typeof record.custom_badge === "string" ? record.custom_badge : undefined,
    plotLocked: typeof record.plotLocked === "boolean"
      ? record.plotLocked
      : typeof record.plot_locked === "boolean"
        ? record.plot_locked
        : true,
    plotNotes: firstString(record, "plotNotes", "plot_notes", "additionalPlot", "additional_plot"),
    creatorPersonas: rawCreatorPersonas
      ? [normalizeCreatorPersona(rawCreatorPersonas[0]), normalizeCreatorPersona(rawCreatorPersonas[1])]
      : undefined,
    isNew: typeof record.isNew === "boolean" ? record.isNew : typeof record.is_new === "boolean" ? record.is_new : undefined,
    isRecommended: typeof record.isRecommended === "boolean" ? record.isRecommended : typeof record.is_recommended === "boolean" ? record.is_recommended : undefined,
    isPopular: typeof record.isPopular === "boolean" ? record.isPopular : typeof record.is_popular === "boolean" ? record.is_popular : undefined,
    systemPrompt,
    tags,
    customAgeRatingPrompt: firstString(record, "customAgeRatingPrompt", "custom_age_rating_prompt"),
    isPinned: typeof record.isPinned === "boolean" ? record.isPinned : typeof record.is_pinned === "boolean" ? record.is_pinned : undefined,
    isPrivate: typeof record.isPrivate === "boolean" ? record.isPrivate : typeof record.is_private === "boolean" ? record.is_private : undefined,
    displayOrder: typeof record.displayOrder === "number" ? record.displayOrder : typeof record.display_order === "number" ? record.display_order : undefined,
    createdByMe: typeof record.createdByMe === "boolean" ? record.createdByMe : true,
    createdAt,
  } as Work;
}

function updateTimestamp(work: Work): number {
  const record = work as Work & Record<string, unknown>;
  const value = record.updatedAt ?? record.updated_at ?? record.modifiedAt ?? record.modified_at;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  return 0;
}

function discoverLegacyWorks(): Work[] {
  const recovered: Work[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (
      !key ||
      key === STORAGE_KEYS.works ||
      key === STORAGE_KEYS.settings ||
      key === STORAGE_KEYS.chats ||
      key === STORAGE_KEYS.chatsV1 ||
      key === STORAGE_KEYS.deletedIds ||
      key === STORAGE_KEYS.seeded ||
      key === STORAGE_KEYS.userPersonas ||
      /^velvet\.draft\./i.test(key) ||
      /^velvet\.user-personas\./i.test(key)
    ) continue;
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (!LEGACY_WORK_KEY.test(key) && collectLegacyRecords(parsed).length === 0) continue;
      const records = collectLegacyRecords(parsed);
      records.forEach((record, index) => {
        const work = normalizeLegacyWork(record, key, index);
        if (work) recovered.push(work);
      });
    } catch {
      // Ignore non-JSON or unrelated legacy values and continue scanning other keys.
    }
  }
  return recovered;
}

function normalizeSettings(
  saved: Partial<Settings> & { apiKeys?: { key?: string }[]; activeKey?: number },
): Settings {
  let apiKey = typeof saved.apiKey === "string" ? saved.apiKey : "";
  // A short-lived version stored several key slots — keep the one that was selected.
  if (!apiKey && Array.isArray(saved.apiKeys)) {
    const slots = saved.apiKeys.map((k) => (typeof k?.key === "string" ? k.key : ""));
    apiKey = slots[Number(saved.activeKey) || 0] || slots.find(Boolean) || "";
  }
  const rawTheme = saved.theme ?? (saved as Record<string, unknown>).chatTheme;
  const theme = rawTheme === "light" || rawTheme === "white" ? "light" : "dark";
  return { apiKey, model: saved.model?.trim() ? saved.model : DEFAULT_MODEL, theme };
}

function loadChats(): Record<string, Chat> {
  const v2 = readJson<Record<string, Chat> | null>(STORAGE_KEYS.chats, null);
  if (v2) return v2;
  // v1 kept one chat per work, keyed by work id — that id becomes the chat id.
  const v1 = readJson<Record<string, Omit<Chat, "id">>>(STORAGE_KEYS.chatsV1, {});
  const migrated: Record<string, Chat> = {};
  for (const [workId, c] of Object.entries(v1)) migrated[workId] = { ...c, id: workId, workId };
  if (Object.keys(migrated).length) {
    localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(migrated));
  }
  return migrated;
}

export function loadState(): AppState {
  const rawCanonicalData = localStorage.getItem(STORAGE_KEYS.works);
  const canonicalData = readJson<unknown>(STORAGE_KEYS.works, []);
  const canonicalRecords = collectLegacyRecords(canonicalData);
  const legacyWorks = discoverLegacyWorks();
  const worksById = new Map<string, Work>();
  const mergeRecovered = (work: Work, preferOnTie = false) => {
    const current = worksById.get(work.id);
    if (!current) {
      worksById.set(work.id, work);
      return;
    }
    const incomingTime = updateTimestamp(work);
    const currentTime = updateTimestamp(current);
    if (incomingTime > currentTime || (preferOnTie && incomingTime === currentTime && incomingTime > 0)) {
      worksById.set(work.id, { ...current, ...work });
    }
  };
  canonicalRecords.forEach((record, index) => {
    const work = normalizeLegacyWork(record, STORAGE_KEYS.works, index);
    if (work) mergeRecovered(work);
  });
  legacyWorks.forEach((work) => mergeRecovered(work));

  const storedDeletedIds = readJson<unknown>(STORAGE_KEYS.deletedIds, []);
  const deletedIds = Array.isArray(storedDeletedIds)
    ? [...new Set(storedDeletedIds.filter((id): id is string => typeof id === "string"))]
    : [];
  const deleted = new Set(deletedIds);
  const seedNeeded = !localStorage.getItem(STORAGE_KEYS.seeded);
  if (seedNeeded) localStorage.setItem(STORAGE_KEYS.seeded, "1");
  for (const official of OFFICIAL_WORKS) {
    if (!worksById.has(official.id)) worksById.set(official.id, official);
    // localStorage에 저장된 수정본(isNew, isRecommended 등)을 official 원본보다 우선
    else {
      const stored = worksById.get(official.id)!;
      worksById.set(official.id, {
        ...official,
        ...stored,
        avatar: stored.avatar || official.avatar,
        // official.ts의 큐레이션 플래그는 항상 우선 — localStorage 캐시로 덮어쓰지 않음
        ageRating: official.ageRating,
        isNew: official.isNew,
        isRecommended: official.isRecommended,
        isPopular: official.isPopular,
        // 관리자가 직접 토글한 경우만 override (isPrivate, isPinned)
        isPrivate: stored.isPrivate ?? official.isPrivate,
        isPinned: stored.isPinned ?? official.isPinned,
      });
    }
  }

  // 비공개 작품 정리: 이전 버전에서 official.ts로 seeded된 비공개 작품 제거
  const PUBLIC_IDS = new Set([
    "work-mwkexjgq-wffrgz", "work-mwkfuqs9-hq2ln5", "work-mwkcur3u-brheit",
    "work-mwkdxn5a-4830i2", "work-mwkffa72-gv2i0k", "work-mwlm9v19-sufka6",
    "work-mwlsas09-jv87fz", "work-mwk5wnr5-5vbjby",
  ]);
  // 15세 시드/샘플 작품은 이 사이트(19세 전용)에서 완전히 제거한다.
  const OFFICIAL_IDS = new Set(OFFICIAL_WORKS.map((w) => w.id));
  const SEED_IDS = new Set(
    [
      ...SEED_WORKS.map((seed) => seed.id),
      "sample-moonlit-contract",
      "sample-bluemoon-bar",
    ].filter((id) => !OFFICIAL_IDS.has(id) && !PUBLIC_IDS.has(id)),
  );
  for (const [id, work] of worksById.entries()) {
    if (OFFICIAL_IDS.has(id)) continue;
    if (SEED_IDS.has(id) || (!work.createdByMe && !PUBLIC_IDS.has(id))) {
      worksById.delete(id);
    }
  }
  // 비공개 작품: 관리자일 때 Supabase에서 fetch (비동기, 로드 후 state 갱신)
  const isAdminNow = localStorage.getItem("miorenne.admin.v1") === "1";
  if (isAdminNow) {
    fetchDraftWorksFromSupabase();
  }

  const savedOrder = readJson<string[] | null>(STORAGE_KEYS.worksOrder, null);
  if (Array.isArray(savedOrder) && savedOrder.length > 0) {
    const orderMap = new Map(savedOrder.map((id, i) => [id, i]));
    for (const [id, work] of worksById.entries()) {
      if (orderMap.has(id)) {
        worksById.set(id, { ...work, displayOrder: orderMap.get(id) });
      }
    }
  }

  const rawUserPersonas = readJson<unknown>(STORAGE_KEYS.userPersonas, []);
  const userPersonas = Array.isArray(rawUserPersonas)
    ? rawUserPersonas.filter((persona): persona is UserPersona =>
        isRecord(persona) &&
        typeof persona.id === "string" &&
        typeof persona.name === "string" &&
        typeof persona.appearance === "string" &&
        typeof persona.personality === "string" &&
        (persona.image === undefined || typeof persona.image === "string") &&
        typeof persona.createdAt === "number",
      )
    : [];
  const userPersonaIdSet = new Set(userPersonas.map((p) => p.id));

  const works = [...worksById.values()]
    .filter(
      (work) =>
        !deleted.has(work.id) &&
        !work.id.startsWith("persona-") &&
        !userPersonaIdSet.has(work.id),
    )
    .map((work) => ({ ...work, ageRating: normalizeAgeRating(work.ageRating) }));

  // Clean up any persona records that might have contaminated STORAGE_KEYS.works
  try {
    const rawStored = readJson<unknown>(STORAGE_KEYS.works, []);
    if (Array.isArray(rawStored) && rawStored.some((item) => isRecord(item) && typeof item.id === "string" && (item.id.startsWith("persona-") || userPersonaIdSet.has(item.id)))) {
      const cleaned = rawStored.filter((item) => !isRecord(item) || typeof item.id !== "string" || (!item.id.startsWith("persona-") && !userPersonaIdSet.has(item.id)));
      localStorage.setItem(STORAGE_KEYS.works, JSON.stringify(cleaned));
    }
  } catch {
    // ignore
  }

  // Persist only when there is actual recovered or seeded data; never replace storage with [].
  const migrationFound = legacyWorks.length > 0;
  if (seedNeeded || migrationFound) {
    try {
      if (works.length > 0 && (canonicalRecords.length > 0 || !rawCanonicalData || migrationFound)) {
        localStorage.setItem(STORAGE_KEYS.works, JSON.stringify(works));
      }
      if (seedNeeded) localStorage.setItem(STORAGE_KEYS.seeded, "1");
    } catch (error) {
      console.warn("작품 데이터를 저장하지 못했어요. 기존 원본은 유지됩니다.", error);
    }
  }
  const chats = loadChats();
  const settings = normalizeSettings(readJson(STORAGE_KEYS.settings, {}));
  return { works, deletedIds, chats, userPersonas, settings, hydrated: true };
}

function getState(): AppState {
  if (typeof window === "undefined") return SERVER_STATE;
  if (!state) state = loadState();
  return state;
}

function persist(next: AppState, prev: AppState) {
  try {
    if (next.works !== prev.works) {
      // official 작품의 Base64 avatar는 용량이 커서 저장 제외 (로드 시 official.ts에서 복구)
      const worksToSave = next.works.map(w =>
        w.isOfficial ? { ...w, avatar: w.avatar?.startsWith("data:") ? "" : w.avatar } : w
      );
      localStorage.setItem(STORAGE_KEYS.works, JSON.stringify(worksToSave));
    }
    if (next.deletedIds !== prev.deletedIds)
      localStorage.setItem(STORAGE_KEYS.deletedIds, JSON.stringify(next.deletedIds));
    if (next.chats !== prev.chats)
      localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(next.chats));
    if (next.userPersonas !== prev.userPersonas)
      localStorage.setItem(STORAGE_KEYS.userPersonas, JSON.stringify(next.userPersonas));
    if (next.settings !== prev.settings)
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next.settings));
  } catch (e) {
    const isQuota =
      e instanceof DOMException &&
      (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
    const msg = isQuota
      ? "저장 공간이 부족합니다. 기존 작품을 백업 후 정리해 주세요."
      : "브라우저 저장 공간이 부족해요. 큰 이미지나 오래된 대화를 정리해 주세요.";
    console.error("persist 실패:", e);
    // toast is imported at the module level; calling it here is safe even outside React.
    try { toast.error(msg); } catch { /* Toaster may not be mounted yet */ }
  }
}

function update(fn: (s: AppState) => AppState) {
  const prev = getState();
  const next = fn(prev);
  persist(next, prev);
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  const [state, setState] = useState<AppState>(SERVER_STATE);
  useEffect(() => {
    setState(getState());
    const listener = () => setState(getState());
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  return state;
}

function fetchDraftWorksFromSupabase() {
  const raw = localStorage.getItem("bluerose.supabase.session");
  const token = raw ? JSON.parse(raw)?.token : undefined;
  if (!token) return;
  supabaseFetchDraftWorks(token).then((drafts) => {
    if (!drafts.length) return;
    update((s) => {
      const existing = new Set(s.works.map((w) => w.id));
      const newWorks = drafts.filter((d) => !existing.has(d.id));
      if (!newWorks.length) return s;
      return { ...s, works: [...s.works, ...newWorks] };
    });
  }).catch(() => {});
}

/** For tests: forget the in-memory copy so the next read reloads localStorage. */
export function resetStoreForTests() {
  state = null;
}

export function newId(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** All chats with a character, newest first. */
export function chatsForWork(chats: Record<string, Chat>, workId: string): Chat[] {
  return Object.values(chats ?? {})
    .filter((c) => c && c.workId === workId && Array.isArray(c.messages) && c.messages.length > 0)
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export const actions = {
  saveWork(work: Work) {
    const savedWork: Work = { ...work, ageRating: normalizeAgeRating(work.ageRating) };
    update((s) => {
      const exists = s.works.some((w) => w.id === savedWork.id);
      return {
        ...s,
        works: exists ? s.works.map((w) => (w.id === savedWork.id ? savedWork : w)) : [savedWork, ...s.works],
        deletedIds: s.deletedIds.filter((id) => id !== savedWork.id),
      };
    });
  },
  deleteWork(id: string) {
    update((s) => {
      const chats = Object.fromEntries(Object.entries(s.chats).filter(([, c]) => c.workId !== id));
      return {
        ...s,
        works: s.works.filter((w) => w.id !== id),
        deletedIds: s.deletedIds.includes(id) ? s.deletedIds : [...s.deletedIds, id],
        chats,
      };
    });
  },
  approveWork(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => w.id === id ? { ...w, status: "APPROVED" as const, rejectReason: undefined } : w),
    }));
  },
  rejectWork(id: string, reason: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => w.id === id ? { ...w, status: "REJECTED" as const, rejectReason: reason } : w),
    }));
  },
  /** Blind a reported work immediately (임시조치) with reason. */
  reportWork(id: string, reason: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => w.id === id
        ? { ...w, isReported: true, reportReason: reason, reportedAt: Date.now() }
        : w),
    }));
  },
  /** Un-blind a work (report withdrawn / admin cleared). */
  unreportWork(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => w.id === id
        ? (({ isReported: _r, reportReason: _rr, reportedAt: _ra, ...rest }) => rest)(w)
        : w),
    }));
  },
  setUserMemo(id: string, memo: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) =>
        w.id === id ? { ...w, userMemo: memo.trim() || undefined } : w
      ),
    }));
  },
  toggleLike(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) =>
        w.id === id ? { ...w, liked: !w.liked } : w
      ),
    }));
  },
  toggleWorkNew(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => (w.id === id ? { ...w, isNew: !w.isNew } : w)),
    }));
  },
  toggleWorkRecommended(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => (w.id === id ? { ...w, isRecommended: !w.isRecommended } : w)),
    }));
  },
  toggleWorkPopular(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => (w.id === id ? { ...w, isPopular: !w.isPopular } : w)),
    }));
  },
  toggleWorkPin(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => (w.id === id ? { ...w, isPinned: !w.isPinned } : w)),
    }));
  },
  toggleWorkVisibility(id: string) {
    update((s) => ({
      ...s,
      works: s.works.map((w) => (w.id === id ? { ...w, isPrivate: !w.isPrivate } : w)),
    }));
  },
  restoreWorks(data: unknown): number {
    const restored = collectLegacyRecords(data).flatMap((record, index) => {
      const work = normalizeLegacyWork(record, "backup", index);
      return work ? [{ record, work }] : [];
    });
    if (!restored.length) return 0;
    update((s) => {
      const byId = new Map(s.works.map((work) => [work.id, work]));
      for (const { record, work } of restored) {
        const existing = byId.get(work.id);
        const merged = { ...existing, ...work };
        if (existing) {
          const preserveWhenAbsent: [keyof Work, string[]][] = [
            [
              "avatar",
              ["avatar", "avatarUrl", "avatar_url", "image", "imageUrl", "image_url", "profileImage", "profileImageUrl"],
            ],
            ["customBadge", ["customBadge", "custom_badge"]],
            ["bannerCrop", ["bannerCrop", "banner_crop"]],
            ["tagline", ["tagline", "description", "summary", "intro"]],
            [
              "greeting",
              ["greeting", "firstMessage", "first_message", "firstMessageContent", "firstGreeting", "opening", "introduction"],
            ],
            ["episodeBody", ["episodeBody", "episode_body", "episodes", "storyBody", "story_body"]],
            ["publicInfo", ["publicInfo", "public_info", "characterInfo", "character_info", "info"]],
            ["ageRating", ["ageRating", "age_rating"]],
            ["sideCharacters", ["sideCharacters", "side_characters", "subCharacters", "sub_characters", "supportingCharacters", "supporting_characters"]],
            ["plotLocked", ["plotLocked", "plot_locked"]],
            ["plotNotes", ["plotNotes", "plot_notes", "additionalPlot", "additional_plot"]],
            ["creatorPersonas", ["creatorPersonas", "creator_personas"]],
            [
              "systemPrompt",
              [
                "systemPrompt", "system_prompt", "prompt", "personality", "characterPrompt",
                "character_prompt", "world", "worldview", "background", "backgroundSetting",
                "worldSetting", "scenario",
              ],
            ],
            ["tags", ["tags", "tag"]],
            ["createdByMe", ["createdByMe"]],
            ["createdAt", ["createdAt", "created_at", "created"]],
            ["isSample", ["isSample"]],
            ["isOfficial", ["isOfficial"]],
            ["displayOrder", ["displayOrder", "display_order"]],
          ];
          for (const [field, aliases] of preserveWhenAbsent) {
            if (!hasAnyField(record, ...aliases)) Object.assign(merged, { [field]: existing[field] });
          }
        }
        byId.set(work.id, merged);
      }
      const restoredIds = new Set(restored.map(({ work }) => work.id));
      return {
        ...s,
        works: [...byId.values()],
        deletedIds: s.deletedIds.filter((id) => !restoredIds.has(id)),
      };
    });
    return restored.length;
  },
  exportAllWorksAsSeedJson(): string {
    const current = getState().works.filter((w) => !w.id.startsWith("persona-"));
    return JSON.stringify(current, null, 2);
  },
  applySeedWorks(incoming: unknown): number {
    return actions.restoreWorks(incoming);
  },
  reorderWorks(orderedIds: string[]) {
    update((s) => {
      const idToOrder = new Map(orderedIds.map((id, index) => [id, index]));
      const updatedWorks = s.works.map((w) => {
        if (idToOrder.has(w.id)) {
          return { ...w, displayOrder: idToOrder.get(w.id)! };
        }
        return w;
      });
      try {
        localStorage.setItem(STORAGE_KEYS.worksOrder, JSON.stringify(orderedIds));
      } catch {
        // ignore
      }
      return { ...s, works: updatedWorks };
    });
  },
  setMessages(chatId: string, workId: string, messages: ChatMessage[]) {
    update((s) => ({
      ...s,
      chats: {
        ...s.chats,
        [chatId]: {
          ...s.chats[chatId],
          id: chatId,
          workId,
          messages,
          updatedAt: Date.now(),
          personaId: s.chats[chatId]?.personaId ?? null,
        },
      },
    }));
  },
  setChatPersona(chatId: string, workId: string, personaId: string | null) {
    update((s) => ({
      ...s,
      chats: {
        ...s.chats,
        [chatId]: {
          ...s.chats[chatId],
          id: chatId,
          workId,
          messages: s.chats[chatId]?.messages ?? [],
          updatedAt: Date.now(),
          personaId,
        },
      },
    }));
  },
  saveUserPersona(persona: UserPersona) {
    update((s) => ({
      ...s,
      userPersonas: s.userPersonas.some(({ id }) => id === persona.id)
        ? s.userPersonas.map((saved) => saved.id === persona.id ? persona : saved)
        : [persona, ...s.userPersonas],
    }));
  },
  deleteUserPersona(id: string) {
    update((s) => ({
      ...s,
      userPersonas: s.userPersonas.filter((persona) => persona.id !== id),
      chats: Object.fromEntries(
        Object.entries(s.chats).map(([chatId, chat]) => [
          chatId,
          chat.personaId === `user:${id}` ? { ...chat, personaId: null } : chat,
        ]),
      ),
    }));
  },
  /** Starts another chat with the same character; earlier chats stay in the list. */
  newChat(work: Work, personaId: string | null = null, greetingIndex: 1 | 2 | 3 | 4 | 5 = 1): string {
    const id = newId("chat");
    actions.setMessages(id, work.id, startingMessages(work, greetingIndex));
    if (personaId) actions.setChatPersona(id, work.id, personaId);
    return id;
  },
  clearChat(chatId: string) {
    update((s) => {
      const chats = { ...s.chats };
      delete chats[chatId];
      return { ...s, chats };
    });
  },
  deleteChat(chatId: string) {
    update((s) => {
      const chats = { ...s.chats };
      delete chats[chatId];
      return { ...s, chats };
    });
  },
  saveSettings(settings: Partial<Settings>) {
    update((s) => ({ ...s, settings: normalizeSettings({ ...s.settings, ...settings }) }));
  },
  getState,
};

/** The first story is the first assistant line of every new chat. */
export function startingMessages(work: Work, greetingIndex: 1 | 2 | 3 | 4 | 5 = 1): ChatMessage[] {
  const greetingMap: Record<number, string | undefined> = {
    1: work.greeting,
    2: work.greeting2,
    3: work.greeting3,
    4: work.greeting4,
    5: work.greeting5,
  };
  const content = greetingMap[greetingIndex] || work.greeting || "";
  return [{ id: newId("m"), role: "assistant", content, createdAt: Date.now() }];
}
