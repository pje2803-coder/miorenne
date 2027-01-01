import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setAdultVerified } from "@/lib/auth";
import {
  onboardingStore,
  GENRE_CHIPS,
  PERSONALITY_CHIPS,
  type OnboardingData,
} from "@/lib/onboarding";

type Step = 1 | 2 | 3;

export function OnboardingModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>(1);
  const [ageBlocked, setAgeBlocked] = useState(false);
  const [genres, setGenres] = useState<string[]>([]);
  const [genreOther, setGenreOther] = useState("");
  const [personalities, setPersonalities] = useState<string[]>([]);
  const [personalityOther, setPersonalityOther] = useState("");

  function toggleChip<T extends string>(list: T[], item: T, setList: (v: T[]) => void) {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  function finish() {
    const data: OnboardingData = {
      completedAt: Date.now(),
      genres,
      personalities,
      ...(genreOther.trim() ? { genreOther: genreOther.trim() } : {}),
      ...(personalityOther.trim() ? { personalityOther: personalityOther.trim() } : {}),
    };
    onboardingStore.save(data);
    onClose();
  }

  function skip() {
    // 연령 확인은 완료된 경우에만 건너뛰기 허용
    if (step === 1) return; // step 1에서는 건너뛰기 불가
    finish();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-sm rounded-3xl bg-background border border-border/70 shadow-2xl overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="flex gap-1.5">
            {([1, 2, 3] as Step[]).map((s) => (
              <div
                key={s}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  s === step ? "w-6 bg-primary" : s < step ? "w-3 bg-primary/50" : "w-3 bg-muted"
                )}
              />
            ))}
          </div>
          {step > 1 && !ageBlocked && (
            <button
              type="button"
              onClick={skip}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              건너뛰기 <X className="size-3" />
            </button>
          )}
        </div>

        <div className="px-5 pb-6 space-y-5">
          {/* ── STEP 1: 연령 확인 ── */}
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">연령 확인</p>
                <h2 className="font-display text-xl font-bold leading-tight">
                  오늘 밤도,<br />디어나인과 함께 ✦
                </h2>
              </div>
              <div className="rounded-lg bg-lavender/10 border border-lavender/40 px-4 py-3 text-sm leading-relaxed text-lavender">
                본 서비스는 <strong>만 19세 이상 이용가</strong>입니다.<br />
                이용 전 연령을 확인해 주세요.
              </div>
              {ageBlocked ? (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-center leading-relaxed text-destructive">
                    만 19세 미만은 이용하실 수 없습니다.<br />
                    보호자와 함께 이용해 주세요.
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setAgeBlocked(false)}
                  >
                    돌아가기
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="rose"
                    className="w-full"
                    onClick={() => { try { localStorage.setItem("miorenne.adult-confirmed.v1", "1"); } catch {} setAdultVerified(true); setStep(2); }}
                  >
                    만 19세 이상입니다 →
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-muted-foreground text-sm"
                    onClick={() => setAgeBlocked(true)}
                  >
                    만 19세 미만입니다
                  </Button>
                </div>
              )}
            </>
          )}

          {/* ── STEP 2: 선호 장르 ── */}
          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">취향 설문 1/2</p>
                <h2 className="font-display text-xl font-bold leading-tight">
                  어떤 이야기를<br />좋아하세요?
                </h2>
                <p className="text-xs text-muted-foreground">복수 선택 가능해요.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {GENRE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleChip(genres, chip, setGenres)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                      genres.includes(chip)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    )}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              {genres.includes("#기타") && (
                <input
                  type="text"
                  value={genreOther}
                  onChange={(e) => setGenreOther(e.target.value)}
                  placeholder="직접 입력 (예: 무협, 사극)"
                  maxLength={30}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs outline-none focus:border-primary"
                />
              )}
              <Button
                type="button"
                variant="rose"
                className="w-full"
                onClick={() => setStep(3)}
              >
                다음 →
              </Button>
            </>
          )}

          {/* ── STEP 3: 선호 캐릭터 성격 ── */}
          {step === 3 && (
            <>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">취향 설문 2/2</p>
                <h2 className="font-display text-xl font-bold leading-tight">
                  어떤 상대역이<br />설레게 하나요?
                </h2>
                <p className="text-xs text-muted-foreground">복수 선택 가능해요.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {PERSONALITY_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleChip(personalities, chip, setPersonalities)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                      personalities.includes(chip)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    )}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              {personalities.includes("#기타") && (
                <input
                  type="text"
                  value={personalityOther}
                  onChange={(e) => setPersonalityOther(e.target.value)}
                  placeholder="직접 입력"
                  maxLength={30}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs outline-none focus:border-primary"
                />
              )}
              <Button
                type="button"
                variant="rose"
                className="w-full"
                onClick={finish}
              >
                완료 — 취향 저장하기 ✨
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
