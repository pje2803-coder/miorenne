import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Flag,
  GripVertical,
  Heart,
  HelpCircle,
  LogIn,
  Move,
  PencilLine,
  PenLine,
  Pin,
  Search,
  Sparkles,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { actions, chatsForWork, useAppState, type Work } from "@/lib/store";
import { isAdminModeEnabled, resolveAvatar } from "@/lib/avatars";
import { getCurrentUser, useAuth } from "@/lib/auth";
import { AuthDialog } from "@/components/app/AuthDialog";
import { WorkDetailDrawer } from "@/components/app/WorkDetailDrawer";
import { AgeRatingBadge } from "@/components/app/AgeRatingBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useReportsState, reportActions } from "@/lib/reports";
import { AdSlotContainer } from "@/components/app/AdSlotContainer";
import { AttendanceModal } from "@/components/app/AttendanceModal";
import { attendanceActions, useAttendanceState } from "@/lib/attendance";
import { TermsModal } from "@/components/app/TermsModal";
import { OnboardingModal } from "@/components/app/OnboardingModal";
import { onboardingStore, type OnboardingData } from "@/lib/onboarding";
import { APP_NAME } from "@/lib/app-info";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `탐색하기 · ${APP_NAME}` },
      {
        name: "description",
        content: "직진 멍뭉미 연하남부터 능글맞은 여우 바리스타까지, 당신을 기다리는 로맨스 캐릭터를 만나보세요.",
      },
      { property: "og:title", content: `탐색하기 · ${APP_NAME}` },
      { property: "og:description", content: "당신을 기다리는 로맨스 캐릭터를 만나보세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const { works, chats, hydrated } = useAppState();
  const { isAdmin: _isAdmin, user, isCreator, hearts, isAdultVerified } = useAuth();
  const [isAdmin, setIsAdmin] = useState(() =>
    typeof window !== "undefined" ? isAdminModeEnabled() && (getCurrentUser()?.role === "creator") : false
  );
  useEffect(() => {
    const check = () => setIsAdmin(isAdminModeEnabled() && getCurrentUser()?.role === "creator");
    check();
    window.addEventListener("miorenne:auth-change", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("miorenne:auth-change", check);
      window.removeEventListener("storage", check);
    };
  }, []);
  const navigate = useNavigate();
  const isRealCreator = user?.role === "creator";
  
  const [authOpen, setAuthOpen] = useState(false);
  const [selected, setSelected] = useState<Work | null>(null);
  const [query, setQuery] = useState("");
  const [selectedRating, setSelectedRating] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<"all" | "new" | "recommended" | "popular">("all");
  const [showAgeFilters, setShowAgeFilters] = useState(false);
  const [showCategoryFilters, setShowCategoryFilters] = useState(false);
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const attendanceState = useAttendanceState();
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsTab, setTermsTab] = useState<"terms" | "privacy" | "policy">("terms");

  // 온보딩 모달: localStorage가 없으면 1회 표시
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  useEffect(() => {
    const data = onboardingStore.load();
    setOnboardingData(data);
    setOnboardingOpen(data === null);
  }, []);

  function handleOnboardingClose() {
    setOnboardingOpen(false);
    setOnboardingData(onboardingStore.load());
  }

  function resetOnboarding() {
    onboardingStore.clear();
    setOnboardingData(null);
    setOnboardingOpen(true);
  }

  function openTerms(tab: "terms" | "privacy" | "policy") {
    setTermsTab(tab);
    setTermsOpen(true);
  }

  const [isReorderMode, setIsReorderMode] = useState(false);
  const [reorderedList, setReorderedList] = useState<Work[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // 키워드 카테고리 필터
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [showKeywordFilters, setShowKeywordFilters] = useState(false);

  const KEYWORD_GROUPS = [
    {
      label: "분위기",
      keywords: ["SF", "개그", "궁정물", "느와르", "달달물", "동양풍", "드라마", "로코", "로맨스", "로판", "무협", "미스터리", "서스펜스", "서양풍", "성장물", "소년만화", "수인물", "시대극", "액션", "오컬트", "음식", "이세계물", "일상", "잔잔물", "재회물", "추리", "판타지", "학원", "현대물", "스릴러", "힐링물", "캠퍼스물"],
    },
    {
      label: "캐릭터",
      keywords: ["기사", "뱀파이어", "비서", "선생님", "여장남자", "연예인", "의사", "이종족", "인외존재", "재벌", "천사악마", "히어로"],
    },
    {
      label: "남성",
      keywords: ["근육남", "까칠남", "능글남", "능력남", "다정남", "대형견남", "매력남", "무심남", "순수남", "상처남", "소심남", "순정남", "순진남", "연하남", "유혹남", "재벌남", "직진남", "철벽남", "후회남", "평범남"],
    },
    {
      label: "소재",
      keywords: ["가이드버스", "가족", "게임", "결혼", "계약관계", "군대", "기억상실", "다각관계", "부부", "빙의", "사내연애", "사제지간", "삼각관계", "선결혼후연애", "선후배", "소꿉친구", "순애", "신분차이", "쌍방구원", "썸", "아르바이트", "아이돌", "애증", "연애", "영혼바뀜", "오메가버스", "오피스물", "오해", "우정", "육아", "이웃", "조선", "짝사랑", "차원이동", "첫사랑", "초능력", "친구", "트라우마", "환생", "회귀"],
    },
  ] as const;

  const official = works.filter((w) => w.isOfficial);
  const others = works
    .filter((w) => !w.isOfficial && !w.id.startsWith("persona-"))
    .sort((a, b) => b.createdAt - a.createdAt);

  const visibleWorks = useMemo(() => {
    if (!hydrated) return [];
    const list = [...official, ...others];
    return list.filter((w) => {
      if (!isAdmin && !isAdultVerified && (w.ageRating ?? "15") === "19") return false;
      if (w.isPrivate && !isAdmin) return false;
      // Reported works are temporarily blinded for everyone (until the report is withdrawn).
      if (w.isReported && !isAdmin) return false;
      return true;
    });
  }, [official, others, isAdmin, hydrated]);

  const effectiveSelectedRating = !isAdmin && selectedRating === "19" ? null : selectedRating;

  const filteredWorks = useMemo(() => {
    let list = visibleWorks;
    if (effectiveSelectedRating) {
      list = list.filter((work) => (work.ageRating ?? "15") === effectiveSelectedRating);
    }
    if (selectedCategory === "new") {
      list = list.filter((work) => work.isNew);
    } else if (selectedCategory === "recommended") {
      list = list.filter((work) => work.isRecommended);
    } else if (selectedCategory === "popular") {
      list = list.filter((work) => work.isPopular);
    }
    const value = query.trim().toLowerCase();
    if (value) {
      list = list.filter((work) => {
        const haystack = [
          work.title,
          work.characterName,
          work.tagline,
          work.tags?.join(" ") ?? "",
        ].join(" ").toLowerCase();
        return haystack.includes(value);
      });
    }
    // 키워드 필터
    if (selectedKeywords.length > 0) {
      list = list.filter((work) => {
        const haystack = [
          work.title ?? "",
          work.characterName ?? "",
          work.tagline ?? "",
          ...(work.tags ?? []),
          work.publicInfo ?? "",
        ].join(" ").toLowerCase();
        return selectedKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
      });
    }
    return [...list].sort((a, b) => {
      // 1. Pinned works first
      const aPinned = !!a.isPinned;
      const bPinned = !!b.isPinned;
      if (aPinned !== bPinned) return aPinned ? -1 : 1;

      // 2. Custom displayOrder set by admin
      const aOrder = typeof a.displayOrder === "number" ? a.displayOrder : null;
      const bOrder = typeof b.displayOrder === "number" ? b.displayOrder : null;
      if (aOrder !== null && bOrder !== null) {
        if (aOrder !== bOrder) return aOrder - bOrder;
      } else if (aOrder !== null) {
        return -1;
      } else if (bOrder !== null) {
        return 1;
      }

      // 3. Fallback: official works first
      const aOfficial = !!a.isOfficial;
      const bOfficial = !!b.isOfficial;
      if (aOfficial !== bOfficial) return aOfficial ? -1 : 1;

      // 4. Fallback: createdAt desc, id asc
      const aTime = a.createdAt ?? 0;
      const bTime = b.createdAt ?? 0;
      if (bTime !== aTime) return bTime - aTime;
      return a.id.localeCompare(b.id);
    });
  }, [visibleWorks, query, effectiveSelectedRating, selectedKeywords]);

  function startReorder() {
    if (!isAdmin) return;
    setReorderedList([...filteredWorks]);
    setIsReorderMode(true);
    toast.info("작품 위치 편집 모드가 켜졌어요! 드래그하거나 화살표를 눌러 순서를 바꾸세요.");
  }

  function handleSaveReorder() {
    const orderedIds = reorderedList.map((w) => w.id);
    actions.reorderWorks(orderedIds);
    setIsReorderMode(false);
    toast.success("작품 순서를 성공적으로 저장했어요! 📌");
  }

  function handleCancelReorder() {
    setIsReorderMode(false);
    setReorderedList([]);
    toast.info("작품 순서 변경을 취소했어요.");
  }

  function moveWork(fromIndex: number, toIndex: number) {
    if (fromIndex < 0 || fromIndex >= reorderedList.length) return;
    if (toIndex < 0 || toIndex >= reorderedList.length) return;
    if (fromIndex === toIndex) return;

    setReorderedList((prev) => {
      const next = [...prev];
      const [item] = next.splice(fromIndex, 1);
      if (item) {
        next.splice(toIndex, 0, item);
      }
      return next;
    });
  }

  const displayList = isReorderMode && reorderedList.length > 0 ? reorderedList : filteredWorks;

  // 블루로즈(오리지널) 작품 / 작가 작품 분리
  const officialList = displayList.filter((w) => w.isOfficial);
  const authorList = displayList.filter((w) => !w.isOfficial);

  function renderWorkGrid(list: Work[]) {
    const AD_EVERY = 6; // 카드 6개마다 광고 1개
    const items: React.ReactNode[] = [];
    list.forEach((w, i) => {
      items.push(
        <WorkCard
          key={w.id}
          work={w}
          index={i}
          totalCount={list.length}
          canManage={hydrated && isAdmin}
          isAdmin={isAdmin}
          isReorderMode={isReorderMode}
          onStartReorder={startReorder}
          onMoveLeft={() => moveWork(i, i - 1)}
          onMoveRight={() => moveWork(i, i + 1)}
          onMoveUp={() => moveWork(i, i - 2)}
          onMoveDown={() => moveWork(i, i + 2)}
          onDragStart={(e) => {
            if (!isReorderMode) return;
            setDraggedIndex(i);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (!isReorderMode) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
          }}
          onDrop={(e) => {
            if (!isReorderMode) return;
            e.preventDefault();
            if (draggedIndex !== null && draggedIndex !== i) {
              moveWork(draggedIndex, i);
            }
            setDraggedIndex(null);
          }}
          onClick={() => navigate({ to: "/work/$workId", params: { workId: w.id } })}
          likeCount={0}
          isLiked={false}
          onLike={undefined}
          onToggle={isAdmin ? (id, field) => {
            const work = works.find(wk => wk.id === id);
            if (work) actions.saveWork({ ...work, [field]: !work[field as keyof typeof work] });
          } : undefined}
        />
      );
      // 카드 AD_EVERY개마다 광고 삽입
      if (!isReorderMode && (i + 1) % AD_EVERY === 0 && i < list.length - 1) {
        items.push(
          <AdSlotContainer key={`ad-${w.id}-${i}`} slotType="infeed" />
        );
      }
    });
    return items;
  }

  // 취향 추천 작품: 온보딩 장르/성격 키워드와 태그가 겹치는 작품 우선 노출
  const tasteWorks = useMemo(() => {
    if (!onboardingData || (onboardingData.genres.length === 0 && onboardingData.personalities.length === 0)) return [];
    const keywords = [
      ...onboardingData.genres.map((g) => g.replace("#", "").toLowerCase()),
      ...onboardingData.personalities.map((p) => p.replace("#", "").toLowerCase()),
    ];
    return visibleWorks.filter((w) => {
      const haystack = [
        w.title ?? "",
        w.characterName ?? "",
        w.tagline ?? "",
        ...(w.tags ?? []),
      ].join(" ").toLowerCase();
      return keywords.some((kw) => kw !== "기타" && haystack.includes(kw));
    }).slice(0, 6);
  }, [onboardingData, visibleWorks]);

  return (
    <main className="pb-28">
      <header className="px-5 pb-3 pt-10 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between gap-3">
          {/* 로고 */}
          <img src="/logo.png" alt="Dear Nine" className="h-20 w-auto drop-shadow-md" style={{mixBlendMode: "screen"}} />
          <div className="shrink-0 flex items-center gap-1.5">
            <a
              href="/guide"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground shadow-sm transition-colors hover:border-rose-glow/60 hover:bg-card"
            >
              <HelpCircle className="size-3 text-rose-glow" />
              작품가이드
            </a>

            {user ? (
              <>
              <Link
                to="/my"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-card/90 px-2.5 py-1.5 text-xs text-foreground shadow-sm hover:border-rose-glow/60 transition-colors"
              >
                {user.role === "creator" ? (
                  <>
                    <PencilLine className="size-3 text-rose-glow" />
                    <span className="font-semibold text-rose-glow">렌느 작가</span>
                    </>
                ) : (
                  <>
                    <UserRound className="size-3 text-muted-foreground" />
                    <span className="font-medium max-w-[60px] truncate">{user.nickname}</span>
                    </>
                )}
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAttendanceOpen(true)}
                className="h-8 rounded-full border-rose-glow/40 bg-rose-glow/10 px-3 text-xs text-rose-glow hover:bg-rose-glow/20"
              >
                ⚡ 재화
              </Button>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title={`보유 재화: ${hearts}개 (대화 전송당 1개 소진)`}
                  onClick={() => setAttendanceOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-glow/40 bg-rose-glow/10 px-2.5 py-1.5 text-xs font-semibold text-rose-glow shadow-xs hover:bg-rose-glow/20 transition-colors"
                >
                  <Zap className="size-3 fill-rose-glow text-rose-glow" />
                  <span>{hearts}개</span>
                  <span className="text-rose-glow font-bold">+</span>
                </button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAuthOpen(true)}
                  className="h-8 rounded-full border-rose-glow/40 bg-card/70 px-2.5 text-xs text-rose-glow hover:bg-rose-glow/10 hover:border-rose-glow/70"
                >
                  <LogIn className="size-3 mr-0.5 text-rose-glow" />
                  로그인
                </Button>
              </div>
            )}
          </div>
        </div>

      </header>

      <div className="px-4 pb-3 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="작품, 캐릭터, 태그, 한 줄 소개로 검색"
            className="h-11 rounded-2xl border-border bg-card pl-9 pr-10 text-sm"
          />
          {query && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* 연령 / 분류 필터: ▼ 키로 숨김 */}
        <div className="flex items-center gap-2 pt-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setShowAgeFilters((v) => !v)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
              showAgeFilters
                ? "border-rose-glow/60 bg-rose-glow/10 text-pink-100"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-rose-glow"
            }`}
          >
            연령 ·{" "}
            <span className="font-semibold text-rose-glow">
              {effectiveSelectedRating === null
                ? "전체"
                : effectiveSelectedRating === "all"
                  ? "전체이용가"
                  : effectiveSelectedRating === "15"
                    ? "15세"
                    : "19세"}
            </span>
            <ChevronDown className={`size-3.5 transition-transform ${showAgeFilters ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowCategoryFilters((v) => !v)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
              showCategoryFilters
                ? "border-rose-glow/60 bg-rose-glow/10 text-rose-glow"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-foreground"
            }`}
          >
            신작 ·{" "}
            <span className="font-semibold text-rose-glow">
              {selectedCategory === "all"
                ? "전체"
                : selectedCategory === "new"
                  ? "신작"
                  : selectedCategory === "recommended"
                    ? "추천작"
                    : "인기작"}
            </span>
            <ChevronDown className={`size-3.5 transition-transform ${showCategoryFilters ? "rotate-180" : ""}`} />
          </button>

          {/* 키워드 버튼 (같은 줄) */}
          <button
            type="button"
            onClick={() => setShowKeywordFilters((v) => !v)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
              showKeywordFilters || selectedKeywords.length > 0
                ? "border-rose-glow/60 bg-rose-glow/10 text-rose-glow"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-rose-glow"
            }`}
          >
            🏷️ 키워드{selectedKeywords.length > 0 ? ` · ${selectedKeywords.length}개 선택` : ""}
            <ChevronDown className={`size-3.5 transition-transform ${showKeywordFilters ? "rotate-180" : ""}`} />
          </button>
          {selectedKeywords.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedKeywords([])}
              className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
            >
              초기화
            </button>
          )}
        </div>

        {showAgeFilters && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedRating(null)}
            className={`h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors ${
              effectiveSelectedRating === null
                ? "border-rose-glow/60 bg-rose-glow/20 text-pink-100 font-semibold shadow-sm"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-rose-glow"
            }`}
          >
            전체
          </button>
          <button
            type="button"
            onClick={() => setSelectedRating("all")}
            className={`h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors ${
              effectiveSelectedRating === "all"
                ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 font-semibold shadow-sm"
                : "border-border bg-card text-muted-foreground hover:border-emerald-400/40 hover:text-emerald-200"
            }`}
          >
            전체이용가
          </button>
          <button
            type="button"
            onClick={() => setSelectedRating("15")}
            className={`h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors ${
              effectiveSelectedRating === "15"
                ? "border-amber-400/60 bg-amber-500/20 text-amber-200 font-semibold shadow-sm"
                : "border-border bg-card text-muted-foreground hover:border-amber-400/40 hover:text-amber-200"
            }`}
          >
            15세
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setSelectedRating("19")}
              className={`h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                effectiveSelectedRating === "19"
                  ? "border-purple-400/60 bg-purple-500/20 text-purple-200 font-semibold shadow-sm"
                  : "border-border bg-card text-muted-foreground hover:border-purple-400/40 hover:text-purple-200"
              }`}
            >
              19세
            </button>
          )}
        </div>
        )}

        {(
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-border/50">          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`h-7 shrink-0 rounded-full border px-3 text-[11px] font-medium transition-colors ${
              selectedCategory === "all"
                ? "border-rose-glow/60 bg-rose-glow/20 text-rose-glow font-semibold shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-foreground"
            }`}
          >
            전체 작품
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("new")}
            className={`h-7 shrink-0 rounded-full border px-3 text-[11px] font-medium transition-colors ${
              selectedCategory === "new"
                ? "border-rose-glow/60 bg-rose-glow/20 text-foreground font-semibold shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-foreground"
            }`}
          >
            ✨ 신작
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("recommended")}
            className={`h-7 shrink-0 rounded-full border px-3 text-[11px] font-medium transition-colors ${
              selectedCategory === "recommended"
                ? "border-amber-400/60 bg-amber-500/20 text-amber-200 font-semibold shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-amber-300/40 hover:text-amber-100"
            }`}
          >
            ⭐ 추천작
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("popular")}
            className={`h-7 shrink-0 rounded-full border px-3 text-[11px] font-medium transition-colors ${
              selectedCategory === "popular"
                ? "border-purple-400/60 bg-purple-500/20 text-purple-200 font-semibold shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-purple-300/40 hover:text-purple-100"
            }`}
          >
            🔥 인기작
          </button>
        </div>
        )}

        {showKeywordFilters && (
          <div className="space-y-2.5 pt-1 pb-1 border-t border-border/40">
            {KEYWORD_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="text-[10px] font-semibold text-muted-foreground mb-1.5 px-0.5">{group.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[...group.keywords].sort((a, b) => a.localeCompare(b, "ko")).map((kw) => {
                    const active = selectedKeywords.includes(kw);
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => {
                          setSelectedKeywords((prev) =>
                            active ? prev.filter((k) => k !== kw) : [...prev, kw]
                          );
                        }}
                        className={`h-7 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                          active
                            ? "border-rose-glow/60 bg-rose-glow/20 text-rose-glow font-semibold"
                            : "border-border bg-card text-muted-foreground hover:border-rose-glow/40 hover:text-rose-glow"
                        }`}
                      >
                        {kw}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 취향 저격 추천 섹션 */}
      {onboardingData && tasteWorks.length > 0 && (
        <section className="px-5 mb-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-primary/80 mb-0.5">취향 저격 추천 ✨</p>
              <div className="flex flex-wrap gap-1">
                {[...onboardingData.genres, ...onboardingData.personalities].filter((k) => k !== "#기타").slice(0, 5).map((k) => (
                  <span key={k} className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary/90">{k}</span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => resetOnboarding()}
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors shrink-0 ml-2"
            >
              취향 재설정
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {tasteWorks.map((work) => {
              const avatar = resolveAvatar(work.avatar);
              return (
                <button
                  key={work.id}
                  type="button"
                  onClick={() => setSelected(work)}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card text-left transition-all hover:border-primary/40 hover:shadow-md"
                  style={{ aspectRatio: "3/4" }}
                >
                  {avatar ? (
                    <img src={avatar} alt={work.characterName} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <div className="size-full bg-gradient-to-br from-slate-800 to-slate-900" />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5">
                    <p className="truncate text-xs font-semibold text-white">{work.characterName}</p>
                    <p className="truncate text-[10px] text-white/70">{work.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {isReorderMode ? (
        <>
          <SectionTitle
            title="작품 위치 편집"
            caption={`${displayList.length}개 전체`}
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-glow/20 text-rose-glow border border-rose-glow/30 px-2.5 py-0.5 text-xs font-semibold animate-pulse">
                <Move className="size-3" /> 위치 편집 중
              </span>
            }
          />
          <section className="grid grid-cols-2 gap-3 px-4">
            {!hydrated &&
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
              ))}
            {hydrated && renderWorkGrid(displayList)}
          </section>
        </>
      ) : (
        <>
          {/* 추천작 슬라이더 */}
          {filteredWorks.filter(w => w.isRecommended).length > 0 && !isReorderMode && (
            <div className="px-4 mb-2">
              <p className="text-xs font-semibold text-primary/80 mb-2 tracking-widest uppercase">✦ 추천작</p>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
                {filteredWorks.filter(w => w.isRecommended).map((w) => {
                  const src = resolveAvatar(w.avatar);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => navigate({ to: "/work/$workId", params: { workId: w.id } })}
                      className="relative shrink-0 w-[72vw] max-w-xs aspect-[3/4] rounded-3xl overflow-hidden snap-center ring-1 ring-primary/50 shadow-2xl"
                    >
                      {src ? (
                        <img src={src} alt={w.characterName} className="absolute inset-0 size-full object-cover" />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-rose" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <p className="text-[11px] font-bold tracking-widest uppercase text-primary mb-1">{w.characterName}</p>
                        <p className="text-[18px] font-bold text-white line-clamp-2 leading-snug">{w.title}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {officialList.length > 0 && (
            <>
              <SectionTitle
                title="MIORENNE 작품"
                caption={`${officialList.length}개`}
                action={
                  isAdmin ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={startReorder}
                      className="h-7 rounded-full border-rose-glow/40 bg-rose-glow/10 px-2.5 text-xs text-rose-glow hover:bg-rose-glow/20 hover:border-rose-glow/70"
                      title="작품 카드를 꾹 누르거나 이 버튼을 클릭하여 순서를 편집할 수 있어요"
                    >
                      <ArrowUpDown className="size-3 mr-1 text-rose-glow" />
                      순서 편집
                    </Button>
                  ) : undefined
                }
              />
              <section className="grid grid-cols-2 gap-3 px-4">
                {!hydrated &&
                  Array.from({ length: 2 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
                  ))}
                {hydrated && renderWorkGrid(officialList)}
              </section>
            </>
          )}

          {authorList.length > 0 && (
            <>
              <SectionTitle title="작가 작품" caption={`${authorList.length}개`} />
              <section className="grid grid-cols-2 gap-3 px-4">
                {hydrated && renderWorkGrid(authorList)}
              </section>
            </>
          )}

          {hydrated && officialList.length === 0 && authorList.length === 0 && (
            <div className="mx-5 mt-5 rounded-2xl border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground">검색 결과가 없어요. 다른 키워드로 다시 시도해 보세요.</p>
            </div>
          )}
        </>
      )}
      {/* Floating Reorder Sticky Bar for Admin */}
      {isReorderMode && (
        <div className="fixed bottom-20 inset-x-4 z-50 flex items-center justify-between gap-3 rounded-2xl border border-rose-glow/50 bg-zinc-950/95 p-3.5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-rose-glow/20 text-rose-glow border border-rose-glow/30">
              <Move className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <span>작품 위치 편집 중</span>
                <span className="flex size-2 rounded-full bg-rose-glow animate-pulse" />
              </p>
              <p className="text-[11px] text-muted-foreground">드래그하거나 화살표를 눌러 위치를 변경하세요</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCancelReorder}
              className="h-8 rounded-xl border-border text-xs text-muted-foreground hover:text-foreground"
            >
              취소
            </Button>
            <Button
              type="button"
              size="sm"
              variant="rose"
              onClick={handleSaveReorder}
              className="h-8 rounded-xl text-xs font-bold shadow-md"
            >
              <Check className="size-3.5 mr-1" /> 순서 저장
            </Button>
          </div>
        </div>
      )}

      {hydrated && works.length === 0 && (
        <div className="mx-5 mt-5 rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">나만의 이야기를 직접 만들어 보세요.</p>
          <Button asChild variant="rose" className="mt-4">
            <Link to="/create">
              <PenLine /> 첫 작품 만들기
            </Link>
          </Button>
        </div>
      )}

      <WorkDetailDrawer
        work={selected}
        hasChat={!!(selected && chatsForWork(chats, selected.id).length)}
        onOpenChange={(o) => !o && setSelected(null)}
      />

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
      <AttendanceModal
        open={attendanceOpen}
        onClose={() => setAttendanceOpen(false)}
        onRewarded={() => { /* hearts are updated via auth store, UI re-renders automatically */ }}
      />

      {/* 온보딩 모달 */}
      {onboardingOpen && <OnboardingModal onClose={handleOnboardingClose} />}

      {/* 약관 푸터 */}
      <footer className="px-5 py-6 text-center text-[11px] text-muted-foreground/60 space-y-1.5">
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <button type="button" onClick={() => openTerms("terms")} className="hover:text-foreground transition-colors underline-offset-2 hover:underline">이용약관</button>
          <span className="opacity-30">|</span>
          <button type="button" onClick={() => openTerms("privacy")} className="hover:text-foreground transition-colors underline-offset-2 hover:underline font-semibold text-muted-foreground/80">개인정보처리방침</button>
          <span className="opacity-30">|</span>
          <button type="button" onClick={() => openTerms("policy")} className="hover:text-foreground transition-colors underline-offset-2 hover:underline">운영정책</button>
        </div>
        <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
      </footer>

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} defaultTab={termsTab} />
    </main>
  );
}

function SectionTitle({
  title,
  caption,
  action,
}: {
  title: string;
  caption: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between px-5 pb-3 pt-6 first-of-type:pt-0">
      <div className="flex items-baseline gap-2">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <span className="text-xs text-muted-foreground">{caption}</span>
      </div>
      {action}
    </div>
  );
}

function WorkCard({
  work,
  index,
  totalCount = 1,
  canManage = false,
  isAdmin = false,
  isReorderMode = false,
  onStartReorder,
  onMoveLeft,
  onMoveRight,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onClick,
  likeCount = 0,
  isLiked = false,
  onLike,
  onToggle,
}: {
  work: Work;
  index: number;
  totalCount?: number;
  canManage?: boolean;
  isAdmin?: boolean;
  isReorderMode?: boolean;
  onStartReorder?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onClick: () => void;
  likeCount?: number;
  isLiked?: boolean;
  onLike?: (e: React.MouseEvent) => void;
  onToggle?: (id: string, field: "isNew" | "isRecommended" | "isPopular" | "isPrivate") => void;
}) {
  const src = resolveAvatar(work.avatar);
  const { reports } = useReportsState();
  const isWorkBlurred = reports.some((r) => r.targetId === work.id && r.type === "work" && r.blurred);
  const [showBlurred, setShowBlurred] = useState(false);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressTriggeredRef = useRef(false);

  const startLongPress = () => {
    if (!canManage || isReorderMode) return;
    isLongPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        try {
          navigator.vibrate(50);
        } catch {}
      }
      onStartReorder?.();
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isReorderMode || isLongPressTriggeredRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClick();
  };

  return (
    <div
      draggable={isReorderMode}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onTouchStart={startLongPress}
      onTouchEnd={cancelLongPress}
      onTouchMove={cancelLongPress}
      onMouseDown={startLongPress}
      onMouseUp={cancelLongPress}
      onMouseLeave={cancelLongPress}
      style={{ animationDelay: isReorderMode ? undefined : `${index * 60}ms` }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl text-left shadow-card ring-1 ring-border/60 transition-all select-none ${
        isReorderMode
          ? "animate-wiggle ring-2 ring-rose-glow/80 shadow-rose cursor-grab active:cursor-grabbing scale-[0.98]"
          : "animate-rise hover:ring-primary/40 hover:shadow-lg"
      }`}
    >
      <button
        type="button"
        onClick={handleClick}
        aria-label={`${work.title} 상세 보기`}
        className="relative aspect-[3/4] w-full text-left transition-transform active:scale-[0.98] overflow-hidden rounded-3xl"
      >
        {src ? (
          <img
            src={src}
            alt={work.characterName}
            loading="lazy"
            onError={(e) => {
              const img = e.currentTarget;
              img.onerror = null;
              img.style.display = "none";
            }}
            className={cn(
              "absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105",
              isWorkBlurred && !showBlurred && "blur-xl scale-110"
            )}
          />
        ) : (
          <div className={cn("absolute inset-0 bg-gradient-rose", isWorkBlurred && !showBlurred && "blur-xl")} />
        )}
        <div className="absolute inset-0 bg-gradient-veil" />
        {/* 작품 신고 블러 오버레이 */}
        {isWorkBlurred && !showBlurred && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/60 backdrop-blur-sm rounded-2xl">
            <span className="rounded-full bg-rose-glow/90 px-2.5 py-1 text-[10px] font-bold text-white flex items-center gap-1 shadow">
              <Flag className="size-3" /> 신고 처리된 작품
            </span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowBlurred(true); }}
              className="text-[11px] text-white/70 underline underline-offset-2 hover:text-white"
            >
              가림 해제
            </button>
          </div>
        )}
        <span className="absolute left-1.5 top-1.5 flex flex-nowrap items-center gap-0.5 z-10 max-w-[calc(100%-0.75rem)] overflow-x-auto">
          {isReorderMode ? (
            <span className="flex items-center gap-0.5 rounded-full bg-rose-glow text-white px-1.5 py-0.5 text-[9px] font-bold shadow-md backdrop-blur">
              <GripVertical className="size-2.5" />
              <span>#{index + 1}</span>
            </span>
          ) : null}
          {canManage && work.isPinned && (
            <span className="text-[13px] drop-shadow backdrop-blur">📌</span>
          )}
          {canManage && work.isPrivate && (
            <span className="text-[13px] drop-shadow backdrop-blur">🔒</span>
          )}
          {work.isNew && (
            <span className="text-[13px] drop-shadow backdrop-blur">✨</span>
          )}
          {work.isRecommended && (
            <span className="text-[13px] drop-shadow backdrop-blur">⭐</span>
          )}
          {work.isPopular && (
            <span className="text-[13px] drop-shadow backdrop-blur">🔥</span>
          )}
          {canManage && !isReorderMode && (
            <div className="absolute right-1.5 top-1.5 flex flex-col gap-0.5 z-10">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggle?.(work.id, "isNew"); }}
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold border backdrop-blur shadow-xs ${work.isNew ? "bg-rose-glow/80 text-white border-rose-glow" : "bg-black/40 text-zinc-300 border-zinc-600/60 hover:border-rose-glow/60"}`}
              >✨신작</button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggle?.(work.id, "isRecommended"); }}
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold border backdrop-blur shadow-xs ${work.isRecommended ? "bg-amber-500/80 text-white border-amber-400" : "bg-black/40 text-zinc-300 border-zinc-600/60 hover:border-amber-400/60"}`}
              >⭐추천</button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggle?.(work.id, "isPopular"); }}
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold border backdrop-blur shadow-xs ${work.isPopular ? "bg-purple-500/80 text-white border-purple-400" : "bg-black/40 text-zinc-300 border-zinc-600/60 hover:border-purple-400/60"}`}
              >🔥인기</button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggle?.(work.id, "isPrivate"); }}
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold border backdrop-blur shadow-xs ${work.isPrivate ? "bg-zinc-700/80 text-zinc-200 border-zinc-500" : "bg-black/40 text-zinc-300 border-zinc-600/60 hover:border-zinc-400/60"}`}
              >{work.isPrivate ? "🔒비공개" : "👁공개"}</button>
            </div>
          )}
        </span>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-transparent to-transparent p-2 pt-6" />
      </button>

      {/* 이미지 밖 텍스트 */}
      <button type="button" onClick={handleClick} className="px-2 pt-2 pb-1 text-left">
        <p className="truncate text-[10px] font-bold tracking-widest uppercase text-primary/80">{work.characterName}</p>
        <h2 className="mt-0.5 font-display text-[14px] font-bold leading-snug text-foreground line-clamp-2">
          {work.title}
        </h2>
      </button>

      {/* Reorder Directional Keypad Overlay */}
      {isReorderMode && (
        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute inset-x-2 bottom-2 z-30 rounded-xl bg-zinc-950/92 p-2 border border-rose-glow/40 flex flex-col items-center gap-1 shadow-2xl backdrop-blur-md"
        >
          <span className="text-[10px] font-bold text-rose-glow">위치 이동</span>
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              disabled={index < 2}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMoveUp?.();
              }}
              className="flex size-7 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-rose-glow disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-xs"
              title="위로 이동 (2칸 앞)"
              aria-label="위로 이동"
            >
              <ChevronUp className="size-4" />
            </button>
            <div />

            <button
              type="button"
              disabled={index === 0}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMoveLeft?.();
              }}
              className="flex size-7 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-rose-glow disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-xs"
              title="왼쪽(앞)으로 이동"
              aria-label="왼쪽으로 이동"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              disabled={index >= totalCount - 2}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMoveDown?.();
              }}
              className="flex size-7 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-rose-glow disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-xs"
              title="아래로 이동 (2칸 뒤)"
              aria-label="아래로 이동"
            >
              <ChevronDown className="size-4" />
            </button>
            <button
              type="button"
              disabled={index >= totalCount - 1}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMoveRight?.();
              }}
              className="flex size-7 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-rose-glow disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-xs"
              title="오른쪽(뒤)으로 이동"
              aria-label="오른쪽으로 이동"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
