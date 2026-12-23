import { DEFAULT_AVATAR } from "./avatars";
import { DEFAULT_BANNER_CROP, normalizeCrop, type BannerCrop } from "./banner";
import type { AgeRating } from "./store";

export type SideCharacterDraft = {
  name: string;
  role: string;
  description: string;
  image: string;
};

export type Draft = {
  title: string;
  characterName: string;
  avatar: string;
  bannerCrop: BannerCrop;
  tagline: string;
  greeting: string;
  greeting2: string;
  greeting3: string;
  greeting4: string;
  greeting5: string;
  episodeBody: string;
  publicInfo: string;
  sideCharacters: string;
  /** Structured side-character cards; older drafts without it stay empty. */
  sideCharacterList: SideCharacterDraft[];
  /** Base64 data URL of the work's basic image (upload-only, no URL input). */
  basicImage: string;
  plotLocked: boolean;
  systemPrompt: string;
  ageRating: AgeRating;
  customAgeRatingPrompt: string;
  isPinned: boolean;
  isPrivate: boolean;
  persona1Name: string;
  persona1Image: string;
  persona1Appearance: string;
  persona1Personality: string;
  persona2Name: string;
  persona2Image: string;
  persona2Appearance: string;
  persona2Personality: string;
  tags: string;
  imageMode: "ai" | "upload" | "preset";
  appearance: string;
  chapter1: string;
  chapter1StartsAt: string;
  chapter2: string;
  chapter2StartsAt: string;
  chapter3: string;
  chapter3StartsAt: string;
  relationshipSpeed: "slow" | "normal" | "fast";
};

export const EMPTY_DRAFT: Draft = {
  title: "",
  characterName: "",
  avatar: DEFAULT_AVATAR,
  bannerCrop: DEFAULT_BANNER_CROP,
  tagline: "",
  greeting: "",
  greeting2: "",
  greeting3: "",
  greeting4: "",
  greeting5: "",
  episodeBody: "",
  publicInfo: "",
  sideCharacters: "",
  sideCharacterList: [],
  basicImage: "",
  plotLocked: true,
  systemPrompt: "",
  ageRating: "15",
  customAgeRatingPrompt: "",
  isPinned: false,
  isPrivate: false,
  persona1Name: "",
  persona1Image: "",
  persona1Appearance: "",
  persona1Personality: "",
  persona2Name: "",
  persona2Image: "",
  persona2Appearance: "",
  persona2Personality: "",
  tags: "",
  imageMode: "ai",
  appearance: "",
  chapter1: "",
  chapter1StartsAt: "",
  chapter2: "",
  chapter2StartsAt: "",
  chapter3: "",
  chapter3StartsAt: "",
  relationshipSpeed: "normal",
};

/** Create page has one draft; each edited work gets its own. */
export function draftKey(workId?: string) {
  return workId ? `velvet.draft.edit.${workId}.v1` : "velvet.draft.create.v1";
}

export function readDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    const out = { ...EMPTY_DRAFT };
    for (const k of Object.keys(EMPTY_DRAFT) as (keyof Draft)[]) {
      if (k === "plotLocked" || k === "isPinned" || k === "isPrivate") {
        if (typeof d[k] === "boolean") (out as any)[k] = d[k];
      } else if (typeof d[k] === "string") (out[k] as string) = d[k] as string;
      else if (Array.isArray(d[k])) out[k] = d[k] as any[];
    }
    if (d.ageRating !== "all" && d.ageRating !== "15" && d.ageRating !== "19") out.ageRating = "15";
    out.bannerCrop = normalizeCrop(d.bannerCrop);
    if (!["ai", "upload", "preset"].includes(out.imageMode)) out.imageMode = "ai";
    // Drop stale/broken avatar paths from old drafts so the form always starts from a
    // resolvable image (preset ref, data URL, root path, or http URL).
    const a = out.avatar;
    if (!a.startsWith("preset:") && !a.startsWith("data:") && !a.startsWith("/") && !a.startsWith("http")) {
      out.avatar = DEFAULT_AVATAR;
    }
    return out;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, draft: Draft) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage full: keep the text at least, drop the (large) images.
    try {
      localStorage.setItem(key, JSON.stringify({
        ...draft,
        avatar: DEFAULT_AVATAR,
        bannerCrop: DEFAULT_BANNER_CROP,
        basicImage: "",
        sideCharacterList: draft.sideCharacterList.map((c) => ({ ...c, image: "" })),
      }));
    } catch {
      /* nothing more we can do */
    }
  }
}

export function clearDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
