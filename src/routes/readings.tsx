import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookHeart, Check, ChevronLeft, Compass, MoonStar, RotateCcw, Sparkles, Star } from "lucide-react";
import { CharacterAvatar } from "@/components/app/CharacterAvatar";
import { Button } from "@/components/ui/button";
import { useAppState, type Work } from "@/lib/store";
import {
  analyzeRomanceTaste,
  clearPastLifeResult,
  DAILY_TAROT_CARDS,
  loadDailyTarot,
  loadPastLifeResult,
  localDateKey,
  PAST_LIFE_QUESTIONS,
  recommendWorks,
  ROMANCE_ARCHETYPES,
  saveDailyTarot,
  savePastLifeResult,
  workMatchesArchetype,
  type DailyTarotRecord,
  type PastLifeResult,
} from "@/lib/readings";

export const Route = createFileRoute("/readings")({
  head: () => ({
    meta: [
      { title: "타로·전생 리딩 · Blue Rose" },
      { name: "description", content: "별빛과 오래된 인연이 들려주는 낭만의 리딩." },
      { property: "og:title", content: "타로·전생 리딩 · Blue Rose" },
      { property: "og:description", content: "별빛과 오래된 인연이 들려주는 낭만의 리딩." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TarotReadingPage,
});

export function TarotReadingPage() {
  const { works, hydrated } = useAppState();
  const [storageReady, setStorageReady] = useState(false);
  const [savedResult, setSavedResult] = useState<PastLifeResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [dailyRecord, setDailyRecord] = useState<DailyTarotRecord | null>(null);
  const today = localDateKey();
  const todaysRecord = dailyRecord?.date === today ? dailyRecord : null;

  useEffect(() => {
    setSavedResult(loadPastLifeResult());
    setDailyRecord(loadDailyTarot());
    setStorageReady(true);
    const refreshTarot = () => {
      if (document.visibilityState === "visible") setDailyRecord(loadDailyTarot());
    };
    document.addEventListener("visibilitychange", refreshTarot);
    const timer = window.setInterval(() => setDailyRecord(loadDailyTarot()), 60_000);
    return () => {
      document.removeEventListener("visibilitychange", refreshTarot);
      window.clearInterval(timer);
    };
  }, []);

  const selectedOption = answers[questionIndex];
  const question = PAST_LIFE_QUESTIONS[questionIndex];

  function chooseAnswer(answer: string) {
    setAnswers((current) => {
      const next = current.slice(0, questionIndex);
      next[questionIndex] = answer;
      return next;
    });
  }

  function finishReading() {
    if (answers.length !== PAST_LIFE_QUESTIONS.length || answers.some((answer) => !answer)) return;
    const result: PastLifeResult = {
      archetype: analyzeRomanceTaste(answers),
      answers,
      completedAt: Date.now(),
    };
    savePastLifeResult(result);
    setSavedResult(result);
    setShowResult(true);
  }

  function startAgain() {
    clearPastLifeResult();
    setSavedResult(null);
    setShowResult(false);
    setAnswers([]);
    setQuestionIndex(0);
  }

  function drawCard(cardIndex: number) {
    if (!storageReady || todaysRecord) return;
    const record = saveDailyTarot(cardIndex);
    if (record) setDailyRecord(record);
  }

  return (
    <main className="min-h-dvh space-y-8 px-4 pb-28 pt-8">
      <header className="px-1 pb-1 pt-2 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.35em] text-lavender/70">벨벳 나이트 · 별의 서고</p>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight">타로·전생 리딩</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          오래된 인연의 실타래를 풀고, 오늘 밤 마음에 깃든 별의 속삭임을 들어 보세요.
        </p>
        <div className="mx-auto mt-5 flex w-fit items-center gap-2 text-lavender/55" aria-hidden="true">
          <span className="h-px w-9 bg-lavender/30" /><span>✦</span><span className="h-px w-9 bg-lavender/30" />
        </div>
      </header>

      <section className="overflow-hidden rounded-[1.75rem] border border-lavender/20 bg-[radial-gradient(ellipse_at_top,rgba(192,132,252,0.12),transparent_65%),linear-gradient(145deg,rgba(35,24,42,0.96),rgba(18,15,24,0.98))] shadow-card">
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-lavender/25 bg-lavender/5 text-lavender">
              <BookHeart className="size-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-lavender/65">전생의 기록 · 사랑의 결</p>
              <h2 className="font-display text-xl font-bold">전생의 인연과 사랑의 취향</h2>
            </div>
          </div>

          {!storageReady ? (
            <div className="rounded-2xl border border-white/10 bg-black/10 p-5 text-sm text-muted-foreground">오래된 인연의 문을 여는 중입니다…</div>
          ) : savedResult && !showResult ? (
            <div className="rounded-2xl border border-lavender/15 bg-black/15 p-5 text-center">
              <p className="text-xs text-muted-foreground">지난 리딩에서 마주한 당신의 인연은</p>
              <p className="mt-2 font-display text-2xl font-bold text-lavender">{ROMANCE_ARCHETYPES[savedResult.archetype].title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{ROMANCE_ARCHETYPES[savedResult.archetype].subtitle}</p>
              <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                <Button type="button" variant="rose" onClick={() => setShowResult(true)}>
                  <BookHeart /> 지난 리딩 다시 보기
                </Button>
                <Button type="button" variant="outline" onClick={startAgain}>
                  <RotateCcw /> 다시 테스트하기
                </Button>
              </div>
            </div>
          ) : savedResult && showResult ? (
            <PastLifeResultView
              result={savedResult}
              works={works}
              worksReady={hydrated}
              onRetake={startAgain}
            />
          ) : (
            <div>
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">마음이 이끄는 답을 골라 주세요.</p>
                <span className="rounded-full border border-lavender/15 px-3 py-1 text-xs text-lavender/80">{questionIndex + 1} / 4</span>
              </div>
              <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-rose transition-all duration-500" style={{ width: `${((questionIndex + 1) / PAST_LIFE_QUESTIONS.length) * 100}%` }} />
              </div>
              <h3 className="mb-4 font-display text-lg font-bold leading-relaxed">{question.prompt}</h3>
              <div className="grid gap-2.5">
                {question.options.map((option, index) => {
                  const selected = selectedOption === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => chooseAnswer(option.id)}
                      className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm leading-relaxed transition-all ${selected ? "border-lavender/55 bg-lavender/10 text-lavender shadow-[0_0_24px_rgba(192,132,252,0.08)]" : "border-white/10 bg-black/10 text-foreground/85 hover:border-lavender/30 hover:bg-white/[0.03]"}`}
                    >
                      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs ${selected ? "border-lavender/50 text-lavender" : "border-white/15 text-muted-foreground"}`}>
                        {selected ? <Check className="size-3.5" /> : String.fromCharCode(65 + index)}
                      </span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex items-center justify-between gap-3">
                <Button type="button" variant="ghost" className="text-muted-foreground" disabled={questionIndex === 0} onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}>
                  <ChevronLeft /> 앞의 문항
                </Button>
                {questionIndex < PAST_LIFE_QUESTIONS.length - 1 ? (
                  <Button type="button" variant="rose" disabled={!selectedOption} onClick={() => setQuestionIndex((index) => Math.min(PAST_LIFE_QUESTIONS.length - 1, index + 1))}>
                    다음 문항 <ArrowRight />
                  </Button>
                ) : (
                  <Button type="button" variant="rose" disabled={!selectedOption} onClick={finishReading}>
                    인연의 실타래 풀기 <Sparkles />
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-[1.75rem] border border-lavender/20 bg-[radial-gradient(ellipse_at_top,rgba(192,132,252,0.1),transparent_62%),linear-gradient(155deg,rgba(30,23,38,0.98),rgba(18,15,24,0.99))] p-5 shadow-card sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-lavender/25 bg-lavender/5 text-lavender">
              <MoonStar className="size-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-lavender/65">하루 한 장 · 연애의 별점</p>
              <h2 className="font-display text-xl font-bold">오늘의 연애 타로</h2>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-muted-foreground">{new Date(`${today}T00:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric" })}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">세 장의 비밀스러운 카드 가운데, 오늘 당신의 마음이 향하는 한 장을 골라 보세요.</p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
          {DAILY_TAROT_CARDS.map((card, index) => {
            const selected = todaysRecord?.cardIndex === index;
            const flipped = Boolean(todaysRecord && selected);
            return (
              <button
                key={card.name}
                type="button"
                aria-label={selected ? `${card.name} 카드 펼쳐짐` : `타로 카드 ${index + 1} 선택`}
                aria-pressed={selected}
                disabled={!storageReady || Boolean(todaysRecord)}
                onClick={() => drawCard(index)}
                className="group mx-auto aspect-[0.72] w-full max-w-[112px] [perspective:900px] disabled:cursor-default"
              >
                <span
                  className="relative block size-full rounded-xl transition-transform duration-700 [transform-style:preserve-3d]"
                  style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
                >
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-lavender/45 bg-[radial-gradient(circle_at_center,rgba(192,132,252,0.2),rgba(25,18,32,0.98)_72%)] text-lavender shadow-[0_10px_30px_rgba(0,0,0,0.3)] [backface-visibility:hidden] group-hover:border-lavender/70 group-hover:shadow-[0_0_26px_rgba(192,132,252,0.14)]">
                    <span className="absolute inset-1.5 rounded-lg border border-lavender/15" />
                    <Star className="size-5 text-lavender/80" />
                    <span className="font-display text-2xl">✧</span>
                    <span className="text-[9px] tracking-[0.2em] text-lavender/70">별의 서고</span>
                  </span>
                  <span
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl border border-lavender/60 bg-[radial-gradient(circle_at_center,rgba(192,132,252,0.18),rgba(23,18,30,0.98)_75%)] p-2 text-center text-lavender shadow-[0_10px_30px_rgba(0,0,0,0.35)] [backface-visibility:hidden]"
                    style={{ transform: "rotateY(180deg)" }}
                  >
                    <span className="text-3xl">{card.symbol}</span>
                    <span className="font-display text-xs font-bold leading-tight">{card.name}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {!todaysRecord ? (
          <p className="mt-4 text-center text-xs text-muted-foreground">한 번 펼친 카드는 오늘 밤의 몫으로 남겨 둘게요.</p>
        ) : (
          <div className="mt-5 animate-rise rounded-2xl border border-lavender/20 bg-black/20 p-4 sm:p-5">
            <p className="text-center text-[10px] uppercase tracking-[0.3em] text-lavender/65">오늘의 연애 운세</p>
            <h3 className="mt-1 text-center font-display text-xl font-bold text-lavender">{DAILY_TAROT_CARDS[todaysRecord.cardIndex].name}</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/90">{DAILY_TAROT_CARDS[todaysRecord.cardIndex].fortune}</p>
            <div className="mt-4 rounded-xl border border-primary/15 bg-primary/5 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary/70">오늘의 대화 주제</p>
              <p className="mt-1.5 font-display text-[15px] leading-relaxed text-primary/90">“{DAILY_TAROT_CARDS[todaysRecord.cardIndex].topic}”</p>
            </div>
            <p className="mt-3 text-center text-[10px] text-muted-foreground">내일 자정이 지나면 새로운 카드가 기다립니다.</p>
          </div>
        )}
      </section>

      <p className="px-3 text-center text-[11px] leading-relaxed text-muted-foreground/75">
        이 리딩은 취향을 발견하고 이야기를 즐기기 위한 낭만의 놀이입니다. 정해진 미래를 예언하지 않으니 가벼운 마음으로 머물러 주세요.
      </p>
    </main>
  );
}

function PastLifeResultView({
  result,
  works,
  worksReady,
  onRetake,
}: {
  result: PastLifeResult;
  works: Work[];
  worksReady: boolean;
  onRetake: () => void;
}) {
  const profile = ROMANCE_ARCHETYPES[result.archetype];
  const recommendations = recommendWorks(works, result.archetype);
  const hasMatch = works.some((work) => workMatchesArchetype(work, result.archetype));

  return (
    <div className="animate-rise">
      <div className="rounded-2xl border border-lavender/20 bg-black/15 p-5 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] text-lavender/65">전생의 인연</p>
        <div className="mx-auto mt-3 flex size-14 items-center justify-center rounded-full border border-lavender/30 bg-lavender/5 text-lavender shadow-[0_0_28px_rgba(192,132,252,0.12)]">
          <Sparkles className="size-6" />
        </div>
        <p className="mt-3 font-display text-2xl font-bold text-lavender">{profile.title}</p>
        <p className="mt-1 text-sm text-primary/75">{profile.subtitle}</p>
        <p className="mt-4 text-left text-sm leading-[1.9] text-foreground/85">{profile.story}</p>
      </div>

      <div className="mt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-lavender/60">마음이 닮은 인연</p>
            <h3 className="mt-1 font-display text-lg font-bold">당신과 결이 닮은 인연</h3>
          </div>
          <Compass className="size-5 text-lavender/70" />
        </div>
        {!worksReady ? (
          <p className="mt-3 text-sm text-muted-foreground">당신과 닮은 인연을 찾고 있습니다…</p>
        ) : recommendations.length ? (
          <div className="mt-3 grid gap-2.5">
            {recommendations.map((work) => <RecommendedWorkCard key={work.id} work={work} />)}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-white/10 p-4 text-sm leading-relaxed text-muted-foreground">아직 이 인연을 닮은 작품이 없어요. 새로운 이야기가 등록되면 이곳에 찾아올게요.</p>
        )}
        {worksReady && recommendations.length > 0 && !hasMatch && (
          <p className="mt-2 text-[11px] text-muted-foreground">아직 성향이 뚜렷한 작품이 없어, 최근 등록된 인연을 먼저 모았어요.</p>
        )}
      </div>

      <div className="mt-5 flex justify-center">
        <Button type="button" variant="outline" onClick={onRetake}><RotateCcw /> 다시 테스트하기</Button>
      </div>
    </div>
  );
}

function RecommendedWorkCard({ work }: { work: Work }) {
  return (
    <Link
      to="/chat/$workId"
      params={{ workId: work.id }}
      className="group flex items-center gap-3 rounded-2xl border border-lavender/15 bg-black/15 p-3 transition-colors hover:border-lavender/35 hover:bg-lavender/[0.04]"
    >
      <CharacterAvatar avatar={work.avatar} name={work.characterName} className="size-14 shrink-0 border border-lavender/15" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-lavender/75">{work.characterName}</span>
        <span className="mt-0.5 block truncate font-display text-[15px] font-bold">{work.title}</span>
        <span className="mt-1 block line-clamp-1 text-xs text-muted-foreground">{work.tagline}</span>
      </span>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-lavender/20 text-lavender/75 transition-transform group-hover:translate-x-0.5" aria-label="채팅방으로 이동">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}
