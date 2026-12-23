import { useEffect, useRef, useState } from "react";
import { Check, ImageUp, Images, Loader2, Upload, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fileToAvatarDataUrl, getAvatarPresets, imageUrlToAvatarDataUrl, resetCustomAvatarPreset, saveCustomAvatarPreset, resolveAvatar } from "@/lib/avatars";
import { generatePortrait, PollinationsError } from "@/lib/pollinations";
import { cn } from "@/lib/utils";

export type AvatarMode = "ai" | "upload" | "preset";
type Mode = AvatarMode;

const MODES: { id: Mode; label: string; icon: typeof WandSparkles }[] = [
  { id: "ai", label: "AI 자동 생성", icon: WandSparkles },
  { id: "upload", label: "파일 업로드", icon: ImageUp },
  { id: "preset", label: "기본 이미지", icon: Images },
];

/** Korean chips that append English phrases — the image model understands English best. */
const STYLE_CHIPS = [
  ["은발", "silver hair"],
  ["흑발", "messy black hair"],
  ["금발", "blonde hair"],
  ["붉은 눈", "crimson red eyes"],
  ["안경", "wearing thin glasses"],
  ["검은 정장", "black tailored suit"],
  ["왕자", "royal prince attire"],
  ["기사", "knight in dark armor"],
  ["교복", "school uniform"],
  ["부드러운 미소", "gentle warm smile"],
  ["차가운 눈빛", "cold sharp gaze"],
] as const;

/**
 * Fully controlled: the chosen tab and appearance text live in the parent form's draft, so
 * switching tabs or loading an image never resets anything and they autosave with the form.
 */
export function AvatarPicker({
  value,
  onChange,
  mode,
  onModeChange,
  appearance,
  onAppearanceChange,
  onBeforeImageChange,
}: {
  value: string;
  onChange: (v: string) => void;
  mode: Mode;
  onModeChange: (m: Mode) => void;
  appearance: string;
  onAppearanceChange: (v: string) => void;
  onBeforeImageChange?: () => void;
}) {
  const setMode = onModeChange;
  const setAppearance = (fn: string | ((a: string) => string)) =>
    onAppearanceChange(typeof fn === "function" ? fn(appearance) : fn);
  const [generating, setGenerating] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [pendingPresetKey, setPendingPresetKey] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  const cooldown = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const preview = resolveAvatar(value);

  async function generate() {
    if (!appearance.trim()) {
      toast.error("캐릭터의 외모를 먼저 묘사해 주세요.");
      return;
    }
    onBeforeImageChange?.();
    const ac = new AbortController();
    abortRef.current = ac;
    setGenerating(true);
    try {
      const dataUrl = await generatePortrait(appearance, ac.signal);
      onChange(dataUrl);
      setCooldownUntil(Date.now() + 45_000);
      toast.success("새 프로필 이미지가 완성됐어요 ✨");
    } catch (e) {
      if (ac.signal.aborted) return;
      if (e instanceof PollinationsError && e.retryAfter)
        setCooldownUntil(Date.now() + e.retryAfter * 1000);
      toast.error(e instanceof Error ? e.message : "이미지를 만들지 못했어요.");
    } finally {
      setGenerating(false);
      if (abortRef.current === ac) abortRef.current = null;
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await fileToAvatarDataUrl(file, 800);
      if (pendingPresetKey) {
        saveCustomAvatarPreset(pendingPresetKey, url);
      }
      onChange(url);
      toast.success("이미지를 적용했어요.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
      setPendingPresetKey(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function applyPresetUrl(url: string, key: string) {
    try {
      const dataUrl = await imageUrlToAvatarDataUrl(url);
      saveCustomAvatarPreset(key, dataUrl);
      onChange(`preset:${key}`);
      toast.success("기본 이미지 슬롯을 새 이미지로 교체했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "이미지를 불러오지 못했어요.");
    }
  }

  function addChip(phrase: string) {
    setAppearance((a) => {
      if (a.includes(phrase)) return a;
      return a.trim() ? `${a.trim().replace(/,$/, "")}, ${phrase}` : phrase;
    });
  }

  return (
    <section className="space-y-4">
      <Label className="text-sm">캐릭터 프로필 이미지</Label>

      <div className="flex items-end gap-4">
        <div className="relative aspect-[3/4] w-32 shrink-0 overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
          {preview ? (
            <img src={preview} alt="현재 프로필 이미지"
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.style.display = "none"; }}
              className="size-full object-cover" />
          ) : (
            <div className="size-full bg-gradient-rose" />
          )}
          {(generating || uploading) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/75 text-center text-[11px] text-accent-foreground backdrop-blur-sm">
              <Loader2 className="size-6 animate-spin text-rose-glow" />
              {generating ? "AI가 그리는 중…" : "불러오는 중…"}
            </div>
          )}
        </div>
        <p className="pb-1 text-xs leading-relaxed text-muted-foreground">
          카드와 채팅방에 보이는 이미지예요.
          <br />
          아래에서 만드는 방법을 골라주세요.
        </p>
      </div>

      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all",
              mode === id
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>

      {mode === "ai" && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="appearance" className="text-sm">
                외모 묘사
              </Label>
              <span className="text-[11px] text-muted-foreground">영문일수록 정확해요</span>
            </div>
            <Textarea
              id="appearance"
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              rows={3}
              placeholder="silver hair, deep brown eyes, black high-collar coat, calm and mysterious expression"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STYLE_CHIPS.map(([ko, en]) => (
              <button
                key={en}
                type="button"
                onClick={() => addChip(en)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                  appearance.includes(en)
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
                )}
              >
                {ko}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            생성 시 <span className="text-lavender">upper body shot, detailed atmospheric background, Korean romance webtoon style</span> 스타일이 자동으로 적용돼요.
          </p>
          <Button
            type="button"
            variant="rose"
            className="w-full"
            onClick={generate}
            disabled={generating || cooldown > 0}
          >
            {generating ? (
              <>
                <Loader2 className="animate-spin" /> 그리는 중… (10~30초)
              </>
            ) : cooldown > 0 ? (
              `${cooldown}초 후 다시 생성할 수 있어요`
            ) : (
              <>
                <WandSparkles /> AI 이미지 생성하기
              </>
            )}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            Pollinations.ai 무료 생성 · 약 45초에 한 장
          </p>
        </div>
      )}

      {mode === "upload" && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/*"
            className="hidden"
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <Button
            type="button"
            variant="soft"
            size="xl"
            className="w-full"
            onClick={() => {
              onBeforeImageChange?.();
              fileRef.current?.click();
            }}
            disabled={uploading}
          >
            <Upload /> 파일 업로드
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            JPG, PNG, WEBP 등 15MB 이하 · 이 기기 브라우저에만 저장돼요
          </p>
        </div>
      )}

      {mode === "preset" && (
        <div className="grid grid-cols-4 gap-2.5">
          {getAvatarPresets().map((p) => {
            const v = `preset:${p.key}`;
            const selected = value === v;
            return (
              <div key={p.key} className="relative">
                <button
                  type="button"
                  aria-label={p.label}
                  onClick={() => {
                    onBeforeImageChange?.();
                    onChange(v);
                  }}
                  className={cn(
                    "relative aspect-[3/4] w-full overflow-hidden rounded-xl ring-1 ring-border transition-all",
                    selected && "ring-2 ring-primary shadow-rose",
                  )}
                >
                  <img src={p.src} alt={p.label} className="size-full object-cover" loading="lazy" />
                  {selected && (
                    <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                  )}
                </button>
                <div className="mt-1 flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 flex-1 px-1 text-[10px]"
                    onClick={(event) => {
                      event.stopPropagation();
                      onBeforeImageChange?.();
                      setPendingPresetKey(p.key);
                      fileRef.current?.click();
                    }}
                  >
                    이미지 업로드
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 flex-1 px-1 text-[10px]"
                    onClick={(event) => {
                      event.stopPropagation();
                      resetCustomAvatarPreset(p.key);
                      onChange(`preset:${p.key}`);
                      toast.success("기본 이미지로 초기화했어요.");
                    }}
                  >
                    초기화
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
