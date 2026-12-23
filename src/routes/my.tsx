import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Download,
  Eye,
  EyeOff,
  Flag,
  KeyRound,
  Cpu,
  Pencil,
  Trash2,
  PenLine,
  ExternalLink,
  Upload,
  LogIn,
  LogOut,
  Sparkles,
  ShieldCheck,
  Heart,
  Pin,
  Moon,
  Sun,
  Palette,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { actions, DEFAULT_MODEL, RECOMMENDED_MODELS, STORAGE_KEYS, useAppState, type Work } from "@/lib/store";
import { ADMIN_PASSWORD, isAdminModeEnabled, setAdminModeEnabled, AVATAR_PRESETS } from "@/lib/avatars";
import { useAuth, updateAvatar } from "@/lib/auth";
import { AuthDialog } from "@/components/app/AuthDialog";
import { reportActions, useReportsState, REPORT_REASON_LABELS } from "@/lib/reports";
import { attendanceActions } from "@/lib/attendance";
import { AttendanceModal } from "@/components/app/AttendanceModal";
import { TermsModal } from "@/components/app/TermsModal";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/app/PageHeader";
import { CharacterAvatar } from "@/components/app/CharacterAvatar";
import { AgeRatingBadge } from "@/components/app/AgeRatingBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { onboardingStore, type OnboardingData } from "@/lib/onboarding";
import { OnboardingModal } from "@/components/app/OnboardingModal";
import { APP_NAME } from "@/lib/app-info";
import { updateNickname } from "@/lib/auth";
import { CurrencyManager } from "@/components/app/CurrencyManager";

export const Route = createFileRoute("/my")({
  head: () => ({
    meta: [
      { title: `마이페이지 · ${APP_NAME}` },
      {
        name: "description",
        content: "OpenRouter API 키와 AI 모델을 설정하고, 내가 만든 작품을 관리하세요.",
      },
      { property: "og:title", content: "마이페이지 · Blue Rose" },
      { property: "og:description", content: "API 키, 모델 설정과 내 작품 관리." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyPage,
});

const CUSTOM = "__custom__";

function MyPage() {
  const { settings, works, chats, hydrated } = useAppState();
  const { user, logout, quickLoginAsCreator, hearts, isCreator, isAdultVerified, setAdultVerified } = useAuth();
  const { reports } = useReportsState();
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsTab, setTermsTab] = useState<"terms" | "privacy" | "policy">("terms");
  const [currencyManagerOpen, setCurrencyManagerOpen] = useState(false);

  // 온보딩 취향 설문
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(() => onboardingStore.load());
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  function handleOnboardingClose() {
    setOnboardingOpen(false);
    setOnboardingData(onboardingStore.load());
  }

  function openTerms(tab: "terms" | "privacy" | "policy") {
    setTermsTab(tab);
    setTermsOpen(true);
  }
  const [authOpen, setAuthOpen] = useState(false);
  const [authDefaultTab, setAuthDefaultTab] = useState<"login" | "signup">("login");
  const [apiKey, setApiKey] = useState("");
  const [adminApiKey, setAdminApiKey] = useState("");
  const [showAdminKey, setShowAdminKey] = useState(false);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [custom, setCustom] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [toDelete, setToDelete] = useState<Work | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null); // chatId
  const [confirmDeleteAllChats, setConfirmDeleteAllChats] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminPw, setAdminPw] = useState("");
  const [adminTapCount, setAdminTapCount] = useState(0);
  const adminTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSecretTap = () => {
    const next = adminTapCount + 1;
    setAdminTapCount(next);
    if (adminTapTimer.current) clearTimeout(adminTapTimer.current);
    if (next >= 7) {
      setAdminTapCount(0);
      setAdminLoginOpen((v) => !v);
      setAdminPw("");
    } else {
      adminTapTimer.current = setTimeout(() => setAdminTapCount(0), 2000);
    }
  };
  const restoreInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hydrated) return;
    setApiKey(settings.apiKey);
    setAdminApiKey(settings.adminApiKey ?? "");
    setModel(settings.model);
    setTheme(settings.theme === "light" ? "light" : "dark");
    setCustom(!RECOMMENDED_MODELS.some((m) => m.id === settings.model));
    setAdminMode(Boolean(user?.role === "creator" && (isCreator || isAdminModeEnabled())));
  }, [hydrated, isCreator, settings.apiKey, settings.adminApiKey, settings.model, settings.theme, user]);

  const isRealCreator = user?.role === "creator";
  const isAdmin = Boolean(isRealCreator && (isCreator || adminMode));
  const mine = works
    .filter((w) => !w.id.startsWith("persona-") && isRealCreator && (isAdmin || (w.ageRating ?? "15") !== "19"))
    .sort((a, b) => b.createdAt - a.createdAt);
  // Works submitted by this user (any role) — shown in My Works with status info
  const myWorks = user && !isRealCreator
    ? works
        .filter((w) => w.createdByMe && !w.isOfficial && !w.isSample && !w.id.startsWith("persona-") && (w.status ?? "APPROVED") !== "REJECTED")
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];
  // Works pending admin approval
  const pendingWorks = works
    .filter((w) => w.status === "PENDING")
    .sort((a, b) => b.createdAt - a.createdAt);
  const dirty = apiKey !== settings.apiKey || adminApiKey !== (settings.adminApiKey ?? "") || model !== settings.model || theme !== (settings.theme ?? "dark");

  // 작품별 통계: 대화 세션 수 & 총 메시지 수 (유저 발신만)
  const workStats = useMemo(() => {
    const chatList = Object.values(chats ?? {});
    const map: Record<string, { sessions: number; userMessages: number }> = {};
    for (const chat of chatList) {
      if (!chat.workId) continue;
      if (!map[chat.workId]) map[chat.workId] = { sessions: 0, userMessages: 0 };
      map[chat.workId]!.sessions += 1;
      map[chat.workId]!.userMessages += chat.messages.filter((m) => m.role === "user").length;
    }
    return map;
  }, [chats]);

  function save() {
    actions.saveSettings({ apiKey: apiKey.trim(), ...(adminApiKey.trim() ? { adminApiKey: adminApiKey.trim() } : {}), model: model.trim(), theme });
    toast.success("설정을 저장했어요.");
  }

  // 승인 관리
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  // 닉네임 수정
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState("");
  // 아바타 선택
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  function saveNickname() {
    const err = updateNickname(nicknameDraft);
    if (err) { toast.error(err); return; }
    setEditingNickname(false);
    toast.success("닉네임이 변경됐어요.");
  }

  function handleApprove(id: string) {
    actions.approveWork(id);
    toast.success("작품을 승인했어요. 즉시 공개됩니다.");
  }

  function handleRejectSubmit() {
    if (!rejectTarget) return;
    actions.rejectWork(rejectTarget, rejectReason.trim());
    toast.success("작품을 반려했어요.");
    setRejectTarget(null);
    setRejectReason("");
  }

  function handleThemeChange(newTheme: "dark" | "light") {
    setTheme(newTheme);
    actions.saveSettings({ apiKey: apiKey.trim(), ...(adminApiKey.trim() ? { adminApiKey: adminApiKey.trim() } : {}), model: model.trim(), theme: newTheme });
    toast.success(newTheme === "light" ? "채팅창 화면을 화이트 모드로 변경했어요 ☀️" : "채팅창 화면을 다크 모드로 변경했어요 🌙");
  }

  function downloadWorksBackup() {
    const rawChats = localStorage.getItem(STORAGE_KEYS.chats);
    const backup = {
      works,
      chats: rawChats ? JSON.parse(rawChats) : [],
      reports: reportActions.getState().reports,
      attendance: attendanceActions.getState(),
      onboarding: onboardingStore.load(),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `velvet-night-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("작품 및 신고·출석·취향 데이터 백업 파일을 저장했어요.");
  }

  async function restoreWorks(file?: File) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const worksData = parsed?.works ?? parsed;
      const count = actions.restoreWorks(worksData);
      if (parsed?.chats) {
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(parsed.chats));
      }
      if (parsed?.reports) {
        reportActions.importJson({ reports: parsed.reports });
      }
      if (parsed?.attendance) {
        attendanceActions.importJson(parsed.attendance);
      }
      if (parsed?.onboarding) {
        onboardingStore.save(parsed.onboarding);
        setOnboardingData(onboardingStore.load());
      }
      if (!count && !parsed?.chats && !parsed?.reports && !parsed?.attendance && !parsed?.onboarding) {
        toast.error("복원할 데이터가 파일에 없어요.");
        return;
      }
      const chatCount = Array.isArray(parsed?.chats) ? Object.keys(parsed.chats).length : 0;
      toast.success(`${count}개 작품${chatCount ? ` · 채팅 ${chatCount}건` : ""} 및 부가 데이터를 복원했어요.`);
    } catch {
      toast.error("올바른 백업 JSON 파일이 아니에요.");
    } finally {
      if (restoreInput.current) restoreInput.current.value = "";
    }
  }

  function deleteSingleChat(chatId: string) {
    actions.deleteChat(chatId);
    setChatToDelete(null);
    toast.success("대화방을 삭제했어요.");
  }

  function deleteAllChats() {
    const allChatIds = Object.keys(chats);
    allChatIds.forEach((id) => actions.deleteChat(id));
    setConfirmDeleteAllChats(false);
    toast.success(`대화 ${allChatIds.length}개를 모두 삭제했어요.`);
  }

  return (
    <main className="pb-28">
      <PageHeader title="마이페이지" subtitle="모든 정보는 이 기기 브라우저에만 저장돼요" />

      <section className="space-y-5 px-5 py-6">
        {/* 사용자 프로필 카드 */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
          {user ? (
            <div className="space-y-3">
              {/* 행 1: 아바타 + 닉네임 + 로그아웃 */}
              <div className="flex items-center gap-3">
                <div className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-rose-glow/10 border border-rose-glow/20 text-rose-glow font-display font-bold text-lg shadow-sm">
                  {user.avatar ? (
                    <CharacterAvatar avatar={user.avatar} name={user.nickname} className="size-12" />
                  ) : (
                    user.nickname.slice(0, 1)
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker((v) => !v)}
                    className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-muted border border-border text-[10px] hover:bg-accent transition-colors"
                    aria-label="프로필 사진 변경"
                  >
                    <Pencil className="size-2.5" />
                  </button>
                  {showAvatarPicker && (
                    <div className="absolute top-14 left-0 z-50 w-52 rounded-xl border border-border bg-card p-2 shadow-lg">
                      <p className="mb-2 text-[11px] font-semibold text-muted-foreground px-1">프로필 사진 선택</p>
                      <div className="grid grid-cols-5 gap-1">
                        {AVATAR_PRESETS.map((p) => (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => { updateAvatar(`preset:${p.key}`); setShowAvatarPicker(false); toast.success("프로필 사진이 변경됐어요."); }}
                            className="overflow-hidden rounded-full border-2 border-transparent hover:border-rose-glow transition-colors"
                          >
                            <img src={p.src} alt={p.label} className="size-8 object-cover" />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => { updateAvatar(""); setShowAvatarPicker(false); toast.success("프로필 사진을 초기화했어요."); }}
                          className="flex size-8 items-center justify-center rounded-full border border-border bg-muted text-[10px] text-muted-foreground hover:bg-accent transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {/* 닉네임 줄 */}
                  {editingNickname ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="text"
                        value={nicknameDraft}
                        onChange={(e) => setNicknameDraft(e.target.value)}
                        maxLength={20}
                        autoFocus
                        className="h-8 w-32 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveNickname();
                          if (e.key === "Escape") setEditingNickname(false);
                        }}
                      />
                      <Button type="button" size="sm" variant="rose" className="h-7 px-2.5 text-[11px]" onClick={saveNickname}>저장</Button>
                      <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => setEditingNickname(false)}>취소</Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-foreground text-base truncate">{user.nickname}</span>
                      {user.role !== "creator" && (
                        <button type="button" onClick={() => { setNicknameDraft(user.nickname); setEditingNickname(true); }} className="shrink-0 text-muted-foreground/70 hover:text-foreground transition-colors" aria-label="닉네임 수정">
                          <Pencil className="size-3" />
                        </button>
                      )}
                      {user.role === "creator" ? (
                        <Badge className="shrink-0 bg-gradient-to-r from-rose-glow to-amber-500 text-white font-semibold text-[10px] px-2 py-0.5 border-0 shadow-sm">
                          <Sparkles className="size-3 mr-1 inline" /> 렌느 작가
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="shrink-0 text-muted-foreground text-[10px] px-2 py-0.5">독자 회원</Badge>
                      )}
                    </div>
                  )}
                  {/* @아이디 줄 */}
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">@{user.username}</p>
                </div>
                {/* 로그아웃 — 오른쪽 끝 */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => { logout(); toast.success("로그아웃되었어요."); }}
                  className="shrink-0 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-3.5 mr-1" />
                  로그아웃
                </Button>
              </div>

              {/* 행 2: 보유 하트 + 충전하기 */}
              {user.role !== "creator" && (
                <div className="flex items-center gap-2">
                  <Heart className="size-3.5 shrink-0 fill-rose-glow text-rose-glow" />
                  <span className="text-xs font-semibold text-rose-glow">보유 하트 {hearts}개</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAttendanceOpen(true)}
                    className="h-6 rounded-full border-rose-glow/40 bg-rose-glow/10 px-2.5 text-[11px] text-rose-glow hover:bg-rose-glow/20"
                  >
                    🎁 충전하기
                  </Button>
                </div>
              )}
              {user.role === "creator" && (
                <div className="flex items-center gap-1.5">
                  <Heart className="size-3.5 fill-rose-glow text-rose-glow" />
                  <span className="text-xs font-semibold text-rose-glow">⚡ 재화 무제한</span>
                </div>
              )}

              {/* 행 3: 성인 인증 상태 — 렌더링 제외 (SEO 노출 방지) */}

              {user.role === "creator" ? (
                <div className="rounded-xl border border-rose-glow/30 bg-rose-glow/5 p-3 text-xs leading-relaxed flex items-start gap-2.5">
                  <ShieldCheck className="size-4 shrink-0 text-rose-glow mt-0.5" />
                  <div>
                    <p className="font-semibold text-rose-glow">창작자(작가) 권한 활성화됨</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      공식 작품 편집, 기본 아바타 교체 및 창작자 전용 관리 도구를 이용하실 수 있습니다.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground leading-relaxed">
                  독자 계정으로 로그인되어 있습니다. 생성하신 페르소나 및 대화 내역이 브라우저에 안전하게 저장됩니다.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAuthDefaultTab("login");
                    setAuthOpen(true);
                  }}
                  className="text-xs"
                >
                  계정 전환 / 다른 계정 로그인
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                      게스트(손님) 이용 중
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-glow">
                      <Heart className="size-3.5 fill-rose-glow text-rose-glow" />
                      남은 하트 {hearts}개
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    로그인 후 출석체크(+5)와 광고 시청(+3, 하루 3회)으로 무료 하트를 충전할 수 있어요.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Button
                  type="button"
                  variant="rose"
                  size="sm"
                  onClick={() => {
                    setAuthDefaultTab("login");
                    setAuthOpen(true);
                  }}
                  className="text-xs font-semibold"
                >
                  <LogIn className="size-3.5 mr-1" />
                  로그인 / 회원가입
                </Button>

              {/* 관리자 로그인 - 숨김 (하단 탭 영역으로 접근) */}
              {adminLoginOpen && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="password"
                    value={adminPw}
                    onChange={(e) => setAdminPw(e.target.value)}
                    placeholder="비밀번호"
                    className="flex-1 rounded-xl border border-border bg-muted/30 px-3 py-1.5 text-xs outline-none focus:border-primary"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (adminPw === ADMIN_PASSWORD) { quickLoginAsCreator(); setAdminLoginOpen(false); setAdminPw(""); }
                        else setAdminPw("");
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (adminPw === ADMIN_PASSWORD) { quickLoginAsCreator(); setAdminLoginOpen(false); setAdminPw(""); }
                      else setAdminPw("");
                    }}
                    className="rounded-xl bg-rose-glow/20 px-3 py-1.5 text-xs font-semibold text-rose-glow hover:bg-rose-glow/30 transition-colors"
                  >
                    확인
                  </button>
                </div>
              )}
              </div>
            </div>
          )}
        </div>

        {/* 설정 카드 (채팅창 모드 + 관리자 전용 API 키/모델) */}
        <div className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-rose-glow/10 text-rose-glow border border-rose-glow/20">
                <Settings2 className="size-4" />
              </div>
              <div>
                <h2 className="font-bold text-foreground text-sm">설정</h2>
                <p className="text-[11px] text-muted-foreground">채팅창 테마 및 AI 연결 설정</p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground/70">Preferences</span>
          </div>

          {/* 채팅창 모드 (다크 / 화이트) - 모든 사용자에게 표시 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 text-sm font-semibold">
                <Palette className="size-4 text-rose-glow" /> 채팅창 모드
              </Label>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-glow">
                {theme === "light" ? (
                  <>
                    <Sun className="size-3 text-amber-400" /> 화이트 모드
                  </>
                ) : (
                  <>
                    <Moon className="size-3 text-rose-glow" /> 다크 모드
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              캐릭터 대화방의 배경과 말풍선 화면 모드를 선택하세요.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleThemeChange("dark")}
                className={`flex flex-col items-center gap-2.5 rounded-xl border p-3.5 text-center transition-all cursor-pointer ${
                  theme === "dark"
                    ? "border-rose-glow bg-rose-glow/15 ring-2 ring-rose-glow/30 text-foreground font-semibold shadow-xs"
                    : "border-border bg-card/60 text-muted-foreground hover:border-border/80 hover:bg-muted/40"
                }`}
              >
                <div className="flex size-10 items-center justify-center rounded-full bg-zinc-900 border border-zinc-700 text-rose-glow shadow-sm">
                  <Moon className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">다크 모드</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">딥 퍼플 · 벨벳 나이트 감성</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleThemeChange("light")}
                className={`flex flex-col items-center gap-2.5 rounded-xl border p-3.5 text-center transition-all cursor-pointer ${
                  theme === "light"
                    ? "border-rose-glow bg-rose-glow/15 ring-2 ring-rose-glow/30 text-foreground font-semibold shadow-xs"
                    : "border-border bg-card/60 text-muted-foreground hover:border-border/80 hover:bg-muted/40"
                }`}
              >
                <div className="flex size-10 items-center justify-center rounded-full bg-amber-50 border border-amber-200 text-amber-500 shadow-sm">
                  <Sun className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">화이트 모드</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">소프트 화이트 · 눈이 편안한 밝은 테마</p>
                </div>
              </button>
            </div>
          </div>

          {/* API 키 · 모델 설정 — 관리자만 표시 */}
          {isRealCreator && (
            <div className="border-t border-border/60 pt-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="api-key" className="flex items-center gap-2 text-sm">
                  <KeyRound className="size-4 text-rose-glow" /> OpenRouter API 키
                </Label>
                <p className="text-xs text-muted-foreground">대화 기능을 이용하려면 본인의 OpenRouter API 키가 필요합니다.</p>
                <div className="relative">
                  <Input
                    id="api-key"
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-or-v1-..."
                    autoComplete="off"
                    className="pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? "키 숨기기" : "키 보기"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-accent-foreground underline-offset-4 hover:underline"
                >
                  키 발급받기 <ExternalLink className="size-3" />
                </a>
              </div>

              {/* 관리자 전용 API 키 — 관리자만 표시 */}
              {isRealCreator && (
              <div className="space-y-2">
                <Label htmlFor="admin-api-key" className="flex items-center gap-2 text-sm">
                  <KeyRound className="size-4 text-lavender" />
                  관리자 전용 API 키 <span className="text-[10px] rounded-full bg-lavender/20 text-lavender px-2 py-0.5">선택</span>
                </Label>
                <p className="text-xs text-muted-foreground">채팅 시 이 키를 우선 사용합니다. OpenRouter 무료 모델 키를 여기에 입력하면 일반 키를 아낄 수 있습니다.</p>
                <div className="relative">
                  <Input
                    id="admin-api-key"
                    type={showAdminKey ? "text" : "password"}
                    value={adminApiKey}
                    onChange={(e) => setAdminApiKey(e.target.value)}
                    placeholder="sk-or-v1-... (비워두면 위의 일반 키 사용)"
                    autoComplete="off"
                    className="pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminKey((v) => !v)}
                    aria-label={showAdminKey ? "키 숨기기" : "키 보기"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showAdminKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="model-select" className="flex items-center gap-2 text-sm">
                  <Cpu className="size-4 text-rose-glow" /> AI 모델
                </Label>
                <Select
                  value={custom ? CUSTOM : model}
                  onValueChange={(v) => {
                    if (v === CUSTOM) {
                      setCustom(true);
                      return;
                    }
                    setCustom(false);
                    setModel(v);
                  }}
                >
                  <SelectTrigger id="model-select" className="w-full">
                    <p className="break-words text-[11px] leading-relaxed text-muted-foreground">
                      {RECOMMENDED_MODELS.find((recommended) => recommended.id === model)?.label ?? model}
                    </p>
                  </SelectTrigger>
                  <SelectContent>
                    {RECOMMENDED_MODELS.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="h-auto whitespace-normal py-2 text-xs leading-relaxed">
                        <span className="block whitespace-normal break-words">{m.label}</span>
                      </SelectItem>
                    ))}
                    <SelectItem value={CUSTOM}>직접 입력하기…</SelectItem>
                  </SelectContent>
                </Select>
                {custom ? (
                  <Input
                    aria-label="모델 ID 직접 입력"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="예) meta-llama/llama-3.3-70b-instruct:free"
                    className="font-mono text-xs"
                  />
                ) : (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">{model}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  :free 모델은 무료지만 사용량 제한이 있어요.
                </p>
              </div>

              <Button variant="rose" className="w-full" onClick={save} disabled={!dirty}>
                설정 저장
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* 내가 등록한 작품 — 현재 비활성화 */}
      {false && myWorks.length > 0 && !isRealCreator && !!user && (
        <section className="px-5 pb-6">
          <h2 className="font-display text-lg font-bold mb-3">내가 등록한 작품</h2>
          <div className="space-y-2">
            {myWorks.map((w) => {
              const st = w.status ?? "APPROVED";
              const statusLabel =
                st === "PENDING" ? "승인 대기" : st === "REJECTED" ? "반려됨" : "게시 중";
              const statusColor =
                st === "PENDING"
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  : st === "REJECTED"
                  ? "bg-destructive/15 text-destructive border-destructive/30"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
              return (
                <div key={w.id} className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-card/60 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{w.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{w.characterName}</p>
                    {st === "REJECTED" && w.rejectReason && (
                      <p className="mt-1 text-xs text-destructive leading-relaxed">반려 사유: {w.rejectReason}</p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 채팅 대화 관리 섹션 */}
      {hydrated && Object.keys(chats).length > 0 && (
        <section className="px-5 pb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-baseline gap-2">
              <h2 className="font-display text-lg font-bold">채팅 대화 관리</h2>
              <span className="text-sm text-muted-foreground">{Object.keys(chats).length}개</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-destructive border-destructive/40 hover:bg-destructive/10"
              onClick={() => setConfirmDeleteAllChats(true)}
            >
              전체 삭제
            </Button>
          </div>
          <ul className="space-y-2">
            {Object.values(chats)
              .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
              .map((chat) => {
                const work = works.find((w) => w.id === chat.workId);
                const lastMsg = chat.messages.at(-1);
                return (
                  <li
                    key={chat.id}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card/60 px-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {work?.title ?? "삭제된 작품"} · {work?.characterName ?? ""}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {lastMsg
                          ? `${new Date(chat.updatedAt).toLocaleDateString("ko-KR")} · ${chat.messages.length}개 메시지`
                          : "빈 대화"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="shrink-0 text-destructive hover:bg-destructive/10"
                      onClick={() => setChatToDelete(chat.id)}
                    >
                      삭제
                    </Button>
                  </li>
                );
              })}
          </ul>
        </section>
      )}

      {/* 작품별 조회 통계 (관리자 or 창작자) */}
      {(isRealCreator || (user && myWorks.length > 0)) && (
        <section className="px-5 pb-6">
          <h2 className="font-display text-lg font-bold mb-3">작품별 대화 통계</h2>
          <p className="mb-4 text-xs text-muted-foreground">각 작품에서 몇 명이 대화했는지, 총 메시지는 몇 개인지 확인하세요.</p>
          <div className="space-y-2">
            {(isRealCreator ? mine : myWorks)
              .slice()
              .sort((a, b) => {
                const sa = workStats[a.id] ?? { sessions: 0, userMessages: 0 };
                const sb = workStats[b.id] ?? { sessions: 0, userMessages: 0 };
                return sb.sessions !== sa.sessions ? sb.sessions - sa.sessions : sb.userMessages - sa.userMessages;
              })
              .map((w) => {
                const stats = workStats[w.id] ?? { sessions: 0, userMessages: 0 };
                return (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{w.title}</p>
                      <p className="text-xs text-muted-foreground">캐릭터: {w.characterName}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">대화한 사람</p>
                        <p className="text-sm font-semibold text-foreground">{stats.sessions}명</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">총 메시지</p>
                        <p className="text-sm font-semibold text-foreground">{stats.userMessages}개</p>
                      </div>
                    </div>
                  </div>
                );
              })
              .filter(Boolean)}
          </div>
        </section>
      )}

      {/* 관리자(creator) 전용: 전체 작품 관리 섹션 */}
      {isRealCreator && (
        <section className="px-5 pb-6">
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCurrencyManagerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
            >
              <Heart className="size-3.5 fill-amber-400 text-amber-400" /> 재화관리
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-glow/10 border border-rose-glow/30 px-3 py-1 text-xs font-semibold text-rose-glow">
              <Sparkles className="size-3.5" /> 작가(관리자) 권한 상시 활성화됨
            </span>
          </div>

          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-bold">전체 작품 관리</h2>
                <span className="text-sm text-muted-foreground">{mine.length}개</span>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={downloadWorksBackup}>
                  <Download /> 작품 전체 백업(파일 저장)
                </Button>
                <input
                  ref={restoreInput}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(event) => void restoreWorks(event.currentTarget.files?.[0])}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  onClick={() => restoreInput.current?.click()}
                >
                  <Upload /> 작품 불러오기(파일 복원)
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              💾 백업 파일에는 작품 설정·채팅 대화 내용·신고 내역·출석·취향 데이터가 모두 포함됩니다.
              채팅 대화는 별도 자동저장 없이 브라우저 localStorage에만 보관되므로, 기기 변경이나 브라우저 초기화 전에 미리 백업해 두세요.
            </p>

            {hydrated && mine.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center">
                <p className="text-sm text-muted-foreground">관리할 작품이 없어요.</p>
                <Button asChild variant="soft" className="mt-4">
                  <Link to="/create">
                    <PenLine /> 작품 만들기
                  </Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {mine.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
                  >
                    <CharacterAvatar avatar={w.avatar} name={w.characterName} className="size-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1.5 flex-wrap">
                        <p className="truncate font-semibold">{w.title}</p>
                        {w.ageRating && <AgeRatingBadge ageRating={w.ageRating} short className="px-1.5 py-0 text-[9px]" />}
                        {w.isPinned && (
                          <span className="flex items-center gap-0.5 rounded-full bg-rose-glow/20 text-rose-glow border border-rose-glow/40 px-1.5 py-0 text-[9px] font-semibold">
                            <Pin className="size-2.5 fill-current" /> 고정
                          </span>
                        )}
                        {w.isPrivate && (
                          <span className="flex items-center gap-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 px-1.5 py-0 text-[9px] font-semibold">
                            <EyeOff className="size-2.5" /> 비공개
                          </span>
                        )}
                        {w.status === "PENDING" && (
                          <span className="rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5 py-0 text-[9px] font-semibold">
                            승인 대기
                          </span>
                        )}
                        {w.status === "REJECTED" && (
                          <span className="rounded-full bg-destructive/15 text-destructive border border-destructive/30 px-1.5 py-0 text-[9px] font-semibold">
                            반려됨
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {/* 공식/작가 뱃지 토글 */}
                        <button
                          type="button"
                          onClick={() => {
                            const nextIsOfficial = !w.isOfficial;
                            actions.saveWork({
                              ...w,
                              isOfficial: nextIsOfficial,
                              customBadge: nextIsOfficial ? "공식" : "",
                            });
                            toast.success(nextIsOfficial ? "공식 작품으로 변경했어요." : "작가 작품으로 변경했어요.");
                          }}
                          className={`h-7 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${w.isOfficial ? "border-rose-glow/60 bg-rose-glow/20 text-rose-glow hover:bg-rose-glow/30" : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"}`}
                          title="공식/작가 뱃지 전환"
                        >
                          {w.isOfficial ? "공식" : "작가"}
                        </button>
                        {/* 공식이 아닐 때만 뱃지 수정 Input 표시 */}
                        {!w.isOfficial && (
                          <>
                            <Input
                              aria-label="카드 상단 뱃지 텍스트"
                              value={w.customBadge ?? ""}
                              onChange={(e) => {
                                actions.saveWork({ ...w, customBadge: e.target.value });
                              }}
                              placeholder="내 작품"
                              className="h-7 w-24 text-[11px] px-2 py-0"
                              title="카드 상단 뱃지 텍스트 변경"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                actions.saveWork({ ...w });
                                toast.success("저장했어요.");
                              }}
                              className="h-7 rounded-full border border-rose-glow/50 bg-rose-glow/15 text-rose-glow px-2.5 text-[11px] font-semibold hover:bg-rose-glow/25 transition-colors"
                            >
                              저장
                            </button>
                          </>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{w.characterName}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={w.isPinned ? "고정 해제" : "상단 고정"}
                      title={w.isPinned ? "고정 해제" : "상단 고정"}
                      onClick={() => {
                        actions.toggleWorkPin(w.id);
                        toast.success(w.isPinned ? "작품 고정을 해제했어요." : "작품을 상단에 고정했어요! 📌");
                      }}
                      className={w.isPinned ? "text-rose-glow hover:text-rose-glow/70" : "text-muted-foreground hover:text-foreground"}
                    >
                      <Pin className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={w.isPrivate ? "공개로 전환" : "비공개로 전환"}
                      title={w.isPrivate ? "공개로 전환" : "비공개로 전환"}
                      onClick={() => {
                        actions.toggleWorkVisibility(w.id);
                        toast.success(w.isPrivate ? "작품을 공개로 전환했어요." : "작품을 비공개로 전환했어요.");
                      }}
                      className={w.isPrivate ? "text-amber-400 hover:text-amber-300" : "text-muted-foreground hover:text-foreground"}
                    >
                      {w.isPrivate ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                    <Button asChild variant="ghost" size="icon" aria-label="수정">
                      <Link to="/edit/$workId" params={{ workId: w.id }}>
                        <Pencil className="size-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="삭제"
                      onClick={() => setToDelete(w)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 승인 대기 관리 — 관리자 전용 */}
          {pendingWorks.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="font-display text-base font-bold">작품 승인 관리</h3>
                <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 text-xs font-semibold">
                  대기 {pendingWorks.length}건
                </span>
              </div>
              <div className="space-y-3">
                {pendingWorks.map((w) => (
                  <div key={w.id} className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <CharacterAvatar avatar={w.avatar} name={w.characterName} className="size-10 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{w.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{w.characterName} · {new Date(w.createdAt).toLocaleDateString("ko-KR")}</p>
                      </div>
                    </div>
                    {w.tagline && (
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 px-0.5">{w.tagline}</p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="flex-1 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
                        onClick={() => handleApprove(w.id)}
                      >
                        ✓ 승인
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10"
                        onClick={() => { setRejectTarget(w.id); setRejectReason(""); }}
                      >
                        ✕ 반려
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 신고 내역 섹션 */}
      {reports.length > 0 && (
        <section className="space-y-5 px-5 py-6 border-t border-border/40">
          <div className="flex items-center gap-2">
            <Flag className="size-4 text-rose-glow" />
            <h2 className="font-display text-lg font-bold">신고 내역</h2>
            <span className="text-sm text-muted-foreground">{reports.length}건</span>
          </div>
          <ul className="space-y-2.5">
            {reports.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${r.type === "chat" ? "border-rose-glow/30 bg-rose-glow/10 text-rose-glow/80" : "border-rose-glow/40 bg-rose-glow/10 text-rose-glow"}`}>
                        {r.type === "chat" ? "채팅 메시지" : "작품"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(r.reportedAt).toLocaleDateString("ko-KR")}
                      </span>
                      <span className="text-[10px] font-semibold text-muted-foreground/70 border border-border rounded-full px-1.5 py-0.5">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate max-w-[220px]">{r.targetSummary}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {REPORT_REASON_LABELS[r.reason]}
                      {r.detail && <> · {r.detail.slice(0, 40)}{r.detail.length > 40 ? "…" : ""}</>}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[11px] h-7 px-2"
                      onClick={() => {
                        reportActions.toggleBlur(r.id);
                        toast.success(r.blurred ? "가림이 해제됐어요." : "다시 가렸어요.");
                      }}
                    >
                      {r.blurred ? <Eye className="size-3.5 mr-1" /> : <EyeOff className="size-3.5 mr-1" />}
                      {r.blurred ? "가림 해제" : "다시 가리기"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[11px] h-7 px-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        reportActions.withdrawReport(r.id);
                        toast.success("신고를 철회했어요.");
                      }}
                    >
                      <Trash2 className="size-3.5 mr-1" />
                      신고 철회
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>'{toDelete?.title}'을(를) 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              작품과 함께 나눈 대화 기록도 모두 사라지며, 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (toDelete) actions.deleteWork(toDelete.id);
                toast.success("작품을 삭제했어요.");
                setToDelete(null);
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={authDefaultTab} />

      {/* 채팅 단건 삭제 확인 */}
      <AlertDialog open={!!chatToDelete} onOpenChange={(o) => !o && setChatToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>이 대화방을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>삭제하면 대화 내용을 복구할 수 없어요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => chatToDelete && deleteSingleChat(chatToDelete)}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 채팅 전체 삭제 확인 */}
      <AlertDialog open={confirmDeleteAllChats} onOpenChange={setConfirmDeleteAllChats}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>모든 채팅을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              대화 {Object.keys(chats).length}개가 모두 삭제되며 복구할 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={deleteAllChats}
            >
              전체 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 약관 푸터 */}
      <footer className="px-5 py-6 text-center text-[11px] text-muted-foreground/60 space-y-1.5 border-t border-border/30 mt-4">
        {/* 취향 설문 */}
        <div className="mb-3">
          {onboardingData && (
            <div className="flex flex-wrap justify-center gap-1 mb-2">
              {[...onboardingData.genres, ...onboardingData.personalities].filter((k) => k !== "#기타").slice(0, 6).map((k) => (
                <span key={k} className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary/80">{k}</span>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setOnboardingOpen(true)}
            className="rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
          >
            {onboardingData ? "✨ 내 취향 설문 다시하기" : "✨ 취향 설문 시작하기"}
          </button>
        </div>
        {/* 의견/문의 */}
        <div className="mb-4 rounded-xl border border-border/40 bg-muted/20 px-4 py-3 text-left">
          <p className="text-xs font-semibold text-foreground/80 mb-1">📮 의견 / 문의</p>
          <p className="text-[11px] text-muted-foreground leading-relaxed">서비스 이용 중 불편한 점이나 개선 의견은 아래 메일로 보내주세요.</p>
          <a
            href="mailto:blueroseromanse@gmail.com"
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#88B9F5] hover:text-[#a8cbf7] transition-colors hover:underline underline-offset-2"
          >
            📧 blueroseromanse@gmail.com
          </a>
        </div>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <button type="button" onClick={() => openTerms("terms")} className="hover:text-foreground transition-colors hover:underline underline-offset-2">이용약관</button>
          <span className="opacity-30">|</span>
          <button type="button" onClick={() => openTerms("privacy")} className="hover:text-foreground transition-colors hover:underline underline-offset-2 font-semibold text-muted-foreground/80">개인정보처리방침</button>
          <span className="opacity-30">|</span>
          <button type="button" onClick={() => openTerms("policy")} className="hover:text-foreground transition-colors hover:underline underline-offset-2">운영정책</button>
        </div>
        <p>© {new Date().getFullYear()} BLUE ROSE. All rights reserved.</p>
        {/* 숨겨진 관리자 진입 */}
        <div
          className="mt-1 h-4 w-full cursor-default select-none"
          onClick={handleSecretTap}
          aria-hidden="true"
        />
        {adminLoginOpen && (
          <div className="mt-2 flex gap-2 px-4">
            <input
              type="password"
              value={adminPw}
              onChange={(e) => setAdminPw(e.target.value)}
              placeholder="비밀번호"
              autoFocus
              className="flex-1 rounded-xl border border-border bg-muted/30 px-3 py-1.5 text-xs outline-none focus:border-primary"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (adminPw === ADMIN_PASSWORD) { quickLoginAsCreator(); setAdminLoginOpen(false); setAdminPw(""); }
                  else setAdminPw("");
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (adminPw === ADMIN_PASSWORD) { quickLoginAsCreator(); setAdminLoginOpen(false); setAdminPw(""); }
                else setAdminPw("");
              }}
              className="rounded-xl bg-rose-glow/20 px-3 py-1.5 text-xs font-semibold text-rose-glow hover:bg-rose-glow/30 transition-colors"
            >
              확인
            </button>
          </div>
        )}
      </footer>

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} defaultTab={termsTab} />

      {/* 재화관리 — 관리자 전용, 비밀번호 보호 */}
      {isRealCreator && (
        <CurrencyManager open={currencyManagerOpen} onOpenChange={setCurrencyManagerOpen} />
      )}

      {/* 반려 사유 입력 모달 */}
      <AlertDialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>반려 사유 입력</AlertDialogTitle>
            <AlertDialogDescription>
              작성자에게 표시될 반려 사유를 입력해 주세요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="반려 사유 (선택 입력)"
            rows={3}
            maxLength={200}
            className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm outline-none focus:border-primary resize-none"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleRejectSubmit}
            >
              반려 처리
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 온보딩 취향 설문 모달 */}
      {onboardingOpen && <OnboardingModal onClose={handleOnboardingClose} />}

      {/* 충전하기 모달 */}
      <AttendanceModal
        open={attendanceOpen}
        onClose={() => setAttendanceOpen(false)}
      />
    </main>
  );
}
