import vampire from "@/assets/avatar-vampire.jpg";
import bartender from "@/assets/avatar-bartender.jpg";
import lady from "@/assets/avatar-lady.jpg";
import ceo from "@/assets/avatar-ceo.jpg";
import snow from "@/assets/avatar-snow.jpg";
import rain from "@/assets/avatar-rain.jpg";
import ijun from "@/assets/official-seo-ijun.jpg";
import doyun from "@/assets/official-kang-doyun.jpg";
import taeo from "@/assets/official-han-taeo.jpg";
import siwoo from "@/assets/official-baek-siwoo.jpg";
import hajin from "@/assets/official-yu-hajin.jpg";

export const ADMIN_PASSWORD = "b_r071023#&z";
export const ADMIN_STORAGE_KEY = "miorenne.admin.v1";
export const CUSTOM_AVATAR_PRESETS_KEY = "miorenne.avatar-presets.v1";

/** Built-in avatars are stored as "preset:<key>" so saved data survives asset hash changes. */
export const AVATAR_PRESETS = [
  { key: "snow", label: "눈 내리는 밤의 그", src: snow },
  { key: "rain", label: "비 오는 창가의 그", src: rain },
  { key: "ceo", label: "차가운 도시남", src: ceo },
  { key: "lady", label: "장미의 여인", src: lady },
  { key: "preset-1", label: "햇살 옥상의 청량한 소년", src: "/presets/preset-1.png" },
  { key: "preset-2", label: "달빛 대숲의 신비로운 도령", src: "/presets/preset-2.jpg" },
  { key: "preset-3", label: "실버 야경의 냉철한 본부장", src: "/presets/preset-3.jpg" },
  { key: "preset-4", label: "에메랄드 고서관의 대공", src: "/presets/preset-4.jpg" },
  { key: "preset-5", label: "보랏빛 골목의 퇴폐미 보컬", src: "/presets/preset-5.jpg" },
] as const;

export const DEFAULT_AVATAR = "preset:snow";

export function isAdminModeEnabled() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(ADMIN_STORAGE_KEY) === "1" || localStorage.getItem("miorenne.admin.mode") === "1";
}

export function setAdminModeEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  if (enabled) {
    localStorage.setItem(ADMIN_STORAGE_KEY, "1");
    localStorage.setItem("miorenne.admin.mode", "1");
    return;
  }
  localStorage.removeItem(ADMIN_STORAGE_KEY);
  localStorage.removeItem("miorenne.admin.mode");
}

export function getCustomAvatarPresetMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CUSTOM_AVATAR_PRESETS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, string> : {};
  } catch {
    return {};
  }
}

export function getAvatarPresets() {
  return AVATAR_PRESETS.map((preset) => {
    const custom = getCustomAvatarPresetMap()[preset.key];
    return { ...preset, src: custom || preset.src };
  });
}

export function saveCustomAvatarPreset(key: string, src: string) {
  if (typeof window === "undefined") return;
  const map = getCustomAvatarPresetMap();
  map[key] = src;
  localStorage.setItem(CUSTOM_AVATAR_PRESETS_KEY, JSON.stringify(map));
}

export function resetCustomAvatarPreset(key: string) {
  if (typeof window === "undefined") return;
  const map = getCustomAvatarPresetMap();
  delete map[key];
  localStorage.setItem(CUSTOM_AVATAR_PRESETS_KEY, JSON.stringify(map));
}

/** Not offered in the picker, but still resolvable (sample + official works use them). */
const HIDDEN_PRESETS: Record<string, string> = {
  vampire,
  bartender,
  "velvet-ijun": ijun,
  "velvet-doyun": doyun,
  "velvet-taeo": taeo,
  "official-ijun": ijun,
  "official-doyun": doyun,
  "official-taeo": taeo,
  "official-siwoo": siwoo,
  "official-hajin": hajin,
};

export function resolveAvatar(avatar: string | undefined): string | undefined {
  if (!avatar) return undefined;
  if (avatar.startsWith("preset:")) {
    const key = avatar.slice(7);
    return getAvatarPresets().find((p) => p.key === key)?.src ?? HIDDEN_PRESETS[key];
  }
  return avatar;
}

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/**
 * Converts an uploaded image to a Base64 JPEG data URL, keeping its aspect ratio and
 * shrinking the longest side to `maxSide` so it fits comfortably in localStorage.
 */
export function fileToAvatarDataUrl(file: File, maxSide = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/"))
      return reject(new Error("이미지 파일(JPG, PNG 등)만 올릴 수 있어요."));
    if (file.size > MAX_UPLOAD_BYTES)
      return reject(new Error("15MB 이하의 이미지만 올릴 수 있어요."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("이미지를 읽을 수 없어요."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("지원하지 않는 이미지 형식이에요."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("이미지를 처리할 수 없어요."));
        ctx.drawImage(img, 0, 0, w, h);
        // WebP first (smaller), fall back to JPEG when the browser lacks WebP encoding.
        const webp = canvas.toDataURL("image/webp", 0.8);
        const result = webp.startsWith("data:image/webp")
          ? webp
          : canvas.toDataURL("image/jpeg", 0.8);
        resolve(result);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Fetches an image URL without credentials and stores a resized local JPEG data URL. */
export async function imageUrlToAvatarDataUrl(url: string, maxSide = 720): Promise<string> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("올바른 이미지 주소를 입력해 주세요.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("HTTP 또는 HTTPS 이미지 주소만 사용할 수 있어요.");
  }
  const response = await fetch(parsed.href, { mode: "cors", credentials: "omit", redirect: "follow" });
  if (!response.ok) throw new Error("이미지 주소에서 파일을 가져오지 못했어요.");
  const blob = await response.blob();
  const type = blob.type || "image/jpeg";
  const file = new File([blob], "persona-image", { type });
  return fileToAvatarDataUrl(file, maxSide);
}
