/** Free, keyless portrait generation via Pollinations.ai (anonymous tier: ~1 image / 45s per IP). */
export const POLLINATIONS_ENDPOINT = "https://image.pollinations.ai/prompt/";
export const PORTRAIT_SIZE = { width: 512, height: 680 } as const;
export const PORTRAIT_STYLE_SUFFIX = ", upper body shot, detailed atmospheric background, Korean romance webtoon style";

export function withPortraitStyle(prompt: string) {
  const style = PORTRAIT_STYLE_SUFFIX.slice(2).toLowerCase();
  return prompt.toLowerCase().includes(style) ? prompt : `${prompt.trim()}${PORTRAIT_STYLE_SUFFIX}`;
}

export class PollinationsError extends Error {
  retryAfter: number | undefined;
  constructor(message: string, retryAfter?: number) {
    super(message);
    this.retryAfter = retryAfter;
  }
}

/** Adds varied scene choices and polished webtoon styling without forcing a red background. */
export function buildPortraitPrompt(appearance: string) {
  const scene = [
    "soft moonlight filtering through a quiet window",
    "a softly lit late-night cafe with warm ambient lights",
    "a rainy city street glowing with reflections",
    "a calm garden at dusk with subtle bokeh",
    "an elegant room with window light and gentle shadows",
    "a softly blurred night skyline",
  ][Math.floor(Math.random() * 6)];
  return withPortraitStyle([
    "handsome man",
    "romance webtoon male lead portrait, refined semi-realistic Korean webtoon illustration",
    appearance.trim(),
    scene,
    "a varied natural scene background that complements the character rather than a flat solid-color backdrop",
    "upper-body portrait with a balanced, varied composition, expressive handsome face, softly detailed environment",
    "polished linework, subtle painterly shading, cinematic soft lighting, sophisticated color palette, high detail",
    "avoid solid red backgrounds, avoid monochrome red backdrops, no text, no watermark",
  ]
    .filter(Boolean)
    .join(", "));
}

export function buildPollinationsUrl(prompt: string, seed: number) {
  const { width, height } = PORTRAIT_SIZE;
  return `${POLLINATIONS_ENDPOINT}${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&seed=${seed}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new PollinationsError("이미지를 저장 형식으로 바꾸지 못했어요."));
    r.readAsDataURL(blob);
  });
}

/** Generates a portrait and returns it as a Base64 data URL so it can be stored in localStorage. */
export async function generatePortrait(appearance: string, signal?: AbortSignal) {
  const seed = Math.floor(Math.random() * 1_000_000_000);
  const url = buildPollinationsUrl(buildPortraitPrompt(appearance), seed);
  let res: Response;
  try {
    res = await fetch(url, signal ? { signal } : {});
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new PollinationsError("이미지 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  if (!res.ok) {
    const header = Number(res.headers.get("retry-after"));
    const retryAfter = Number.isFinite(header) && header > 0 ? header : undefined;
    if (res.status === 403) {
      throw new PollinationsError(
        "이미지 서버가 요청을 거절했어요. 잠시 후 다시 시도하거나 파일 업로드를 이용해 주세요.",
      );
    }
    if (res.status === 402 || res.status === 429) {
      throw new PollinationsError(
        `무료 생성은 약 45초에 한 장까지예요. ${retryAfter ?? 45}초 후 다시 시도해 주세요.`,
        retryAfter ?? 45,
      );
    }
    throw new PollinationsError(
      `이미지를 만들지 못했어요 (${res.status}). 잠시 후 다시 시도해 주세요.`,
    );
  }
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) {
    throw new PollinationsError("이미지 대신 다른 응답이 왔어요. 잠시 후 다시 시도해 주세요.");
  }
  return blobToDataUrl(blob);
}
