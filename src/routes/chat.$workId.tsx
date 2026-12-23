import { Component, type ErrorInfo, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { copyText, notifyCopied, useLongPressCopy } from "@/lib/clipboard";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { ChatStatus } from "ai";
import {
  Check,
  ChevronLeft,
  KeyRound,
  RefreshCw,
  RotateCcw,
  X,
  Info,
  Plus,
  Copy,
  Menu,
  BookHeart,
  Trash2,
  Pencil,
  Flag,
  Eye,
  Settings,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  actions,
  chatsForWork,
  newId,
  startingMessages,
  useAppState,
  DEFAULT_MODEL,
  RECOMMENDED_MODELS,
  type ChatMessage,
  type Work,
} from "@/lib/store";
import { reportActions, useReportsState } from "@/lib/reports";
import { ReportModal } from "@/components/app/ReportModal";
import { WorkReportModal } from "@/components/app/WorkReportModal";
import { AttendanceModal } from "@/components/app/AttendanceModal";
import { streamReply, filterAiResponse, RANDOM_MODEL_ID } from "@/lib/openrouter";
import { isAdminModeEnabled, resolveAvatar } from "@/lib/avatars";
import { useAuth } from "@/lib/auth";
import { CharacterAvatar } from "@/components/app/CharacterAvatar";
import { WorkDetailDrawer } from "@/components/app/WorkDetailDrawer";
import { PersonaSelectorDialog } from "@/components/app/PersonaSelectorDialog";
import { extractSpecialCommands } from "@/lib/chat-commands";
import { appendApprovedSetting, extractPlotProposals, stripPlotProposals } from "@/lib/plot-proposals";
import {
  getCharacterAutoMemory,
  getCharacterMemory,
  getConversationStreak,
  getWorkAutoMemory,
  recordConversationDay,
  resetMemoryTracker,
  saveCharacterAutoMemory,
  saveCharacterMemory,
  saveWorkAutoMemory,
  type CharacterAutoMemory,
  type WorkAutoMemory,
} from "@/lib/character-memory";
import { extractAndStoreMemory } from "@/lib/memory-extractor";
import {
  RELATIONSHIP_LEVELS,
  clampAffection,
  tryAdvanceLevel,
  parseAffectionDelta,
  parseRelationshipAdvance,
} from "@/lib/relationship";
import {
  isPushOptIn,
  savePushOptIn,
  requestNotificationPermission,
  recordLastSeen,
  isLongAbsent,
  sendProactiveNotification,
  needsPwaInstallPrompt,
  registerSW,
} from "@/lib/push-notification";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { AdultVerifyGate } from "@/components/app/AdultVerifyGate";
const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={cn(
      "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
      props.className
    )}
  />
);


class ChatRouteErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("chat route crashed", error, info);
  }

  override render() {
    if (this.state.error) {
      return (
        <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
          <p className="text-lg font-semibold text-foreground">대화 페이지를 불러오지 못했어요.</p>
          <p className="max-w-sm text-sm text-muted-foreground">{this.state.error.message}</p>
          <div className="flex gap-2">
            <Button variant="default" onClick={() => window.location.reload()}>
              다시 시도
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">뒤로가기</Link>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export const Route = createFileRoute("/chat/$workId")({
  head: () => ({
    meta: [
      { title: "대화 중 · Blue Rose" },
      { name: "description", content: "단 둘만의 로맨스 대화." },
      { property: "og:title", content: "대화 중 · Blue Rose" },
      { property: "og:description", content: "단 둘만의 로맨스 대화." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { session?: string; choosePersona?: boolean; greetingIndex?: number } => ({
    ...(typeof search["session"] === "string" && search["session"] ? { session: search["session"] } : {}),
    ...(search["choosePersona"] === true || search["choosePersona"] === "true" ? { choosePersona: true } : {}),
    ...(typeof search["greetingIndex"] === "number" && search["greetingIndex"] > 0 ? { greetingIndex: search["greetingIndex"] as number } : typeof search["greetingIndex"] === "string" && Number(search["greetingIndex"]) > 0 ? { greetingIndex: Number(search["greetingIndex"]) } : {}),
  }),
  component: () => (
    <ChatRouteErrorBoundary>
      <ChatPage />
    </ChatRouteErrorBoundary>
  ),
});

function useIsTouch() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: none) and (pointer: coarse)");
    const sync = () => setTouch(mq.matches || navigator.maxTouchPoints > 0);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return touch;
}

function ChatPage() {
  const { workId } = Route.useParams();
  const { session, choosePersona, greetingIndex } = Route.useSearch();
  const { works = [], chats = {}, hydrated = false } = useAppState();
  const { isAdmin, user, isCreator, isAdultVerified } = useAuth();
  const isRealCreator = user?.role === "creator";
  
  const navigate = useNavigate();
  const entryStarted = useRef(false);
  const work = (works ?? []).find((w) => w.id === workId) ?? null;
  const isAdultWork = (work?.ageRating ?? "15") === "19";
  const canAccessAdult = isAdmin || isAdultVerified;

  useEffect(() => {
    if (!hydrated || !work || !choosePersona || session || entryStarted.current || (isAdultWork && !canAccessAdult)) return;
    entryStarted.current = true;
    const newSession = actions.newChat(work);
    void navigate({
      to: "/chat/$workId",
      params: { workId: work.id },
      search: { session: newSession, choosePersona: true },
      replace: true,
    });
  }, [choosePersona, hydrated, canAccessAdult, isAdultWork, navigate, session, work]);

  if (!hydrated) return <div className="h-dvh" />;
  if (!work) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="font-display text-lg">이 작품을 찾을 수 없어요</p>
        <Button asChild variant="default">
          <Link to="/">탐색하러 가기</Link>
        </Button>
      </div>
    );
  }
  if (work?.isReported && !isAdmin) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="font-display text-xl font-bold text-destructive">블라인드(임시조치) 처리된 작품입니다</p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          신고 접수로 인해 임시 비공개 처리됐어요. 운영팀 검토 후 처리됩니다.
        </p>
        <Button asChild variant="default" className="mt-2">
          <Link to="/">탐색하러 가기</Link>
        </Button>
      </div>
    );
  }
  if (isAdultWork && !canAccessAdult) {
    return <AdultVerifyGate />;
  }
  if (choosePersona && !session) return <div className="h-dvh" />;
  // No session in the address → continue the most recent chat with this character.
  const chatId = session ?? chatsForWork(chats, work.id)[0]?.id ?? work.id;
  return <ChatRoom key={chatId} work={work} chatId={chatId} choosePersonaAtEntry={choosePersona ?? false} greetingIndex={(greetingIndex ?? 1) as 1|2|3|4|5} />;
}

function ChatRoom({ work, chatId, choosePersonaAtEntry, greetingIndex = 1 }: { work: Work; chatId: string; choosePersonaAtEntry: boolean; greetingIndex?: 1|2|3|4|5 }) {
  const navigate = useNavigate();
  const { chats = {}, settings = { apiKey: "", model: "", theme: "dark" }, userPersonas = [] } = useAppState();
  const { isAdmin, user, isCreator, hearts, consumeHeart } = useAuth();
  const isLight = settings.theme === "light";
  const apiKey = (isCreator && settings.adminApiKey?.trim() ? settings.adminApiKey : settings.apiKey ?? "").trim();
  const isTouch = useIsTouch();
  const stored = Array.isArray(chats[chatId]?.messages) ? chats[chatId].messages : [];
  const selectedPersonaId = chats[chatId]?.personaId ?? null;
  const selectedPersona = resolvePersona(work, selectedPersonaId, userPersonas);
  const greeting = useMemo(() => startingMessages(work, greetingIndex), [work, greetingIndex]);
  const greetingCount = useMemo(() => [work.greeting, work.greeting2, work.greeting3, work.greeting4, work.greeting5].filter(Boolean).length, [work]);
  const isUntouchedOpening = stored?.length === 1 && stored[0]?.role === "assistant";
  const messages: ChatMessage[] =
    stored && stored.length > 0 && !isUntouchedOpening ? stored : greeting;

  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [showPersonaSelector, setShowPersonaSelector] = useState(false);
  const [showGreetingSelector, setShowGreetingSelector] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [memoryDraft, setMemoryDraft] = useState("");
  const [charAutoMemoryDraft, setCharAutoMemoryDraft] = useState<CharacterAutoMemory | null>(null);
  const [workAutoMemoryDraft, setWorkAutoMemoryDraft] = useState<WorkAutoMemory | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const isSummarizingRef = useRef(false);
  const [streakDays, setStreakDays] = useState(0);
  // 사귀기 상태: localStorage에 workId별로 저장
  const DATING_KEY = `velvet.dating.${work.id}`;
  const [datingStartedAt, setDatingStartedAt] = useState<number | null>(null);
  const datingDays = datingStartedAt
    ? Math.floor((Date.now() - datingStartedAt) / 86400000) + 1
    : null;
  // 50턴 = 사용자 메시지 50개 이상
  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const canStartDating = !datingStartedAt && userTurnCount >= 50;
  // 호감도 & 관계 레벨 (채팅 세션 단위 저장)
  const AFFECTION_KEY = `velvet.affection.${chatId ?? work.id}`;
  const [affection, setAffection] = useState<number>(0);
  const [relationshipLevel, setRelationshipLevel] = useState<number>(() => {
    try { const v = localStorage.getItem(AFFECTION_KEY + ".level"); return v ? Number(v) : 1; } catch { return 1; }
  });
  const speed = work.relationshipSpeed ?? "normal";
  const [proposalStatuses, setProposalStatuses] = useState<Record<string, "approved" | "rejected">>({});
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(false);
  const [unblurredMessages, setUnblurredMessages] = useState<Set<string>>(new Set());
  // 선톡 설정 모달
  const [pushSettingOpen, setPushSettingOpen] = useState(false);
  const [pushOptIn, setPushOptIn] = useState(false);
  const [showPwaBanner, setShowPwaBanner] = useState(false);
  // 신고 모달
  const { reports } = useReportsState();
  const [reportTarget, setReportTarget] = useState<{ messageId: string; summary: string } | null>(null);
  const [workReportOpen, setWorkReportOpen] = useState(false);
  // 충전 모달 (하트 부족)
  const [chargeModalOpen, setChargeModalOpen] = useState(false);
  // 블러 해제된 메시지 ID 세트 (신고는 됐지만 사용자가 임시로 열어본 것)
  // 글자 크기 (1~5단계, 기본 2)
  const FONT_SIZES = ["14px", "16px", "18px", "20px", "23px"] as const;
  const FONT_SIZE_LABELS = ["작게", "기본", "크게", "더 크게", "최대"] as const;
  const LS_FONT_KEY = "velvet.chatFontSize.v1";
  const [fontSizeStep, setFontSizeStep] = useState(1);
  function changeFontSize(idx: number) {
    setFontSizeStep(idx);
    try { localStorage.setItem(LS_FONT_KEY, String(idx)); } catch { /* ignore */ }
  }
  const abortRef = useRef<AbortController | null>(null);
  const runGeneration = useRef(0);
  const sendTimestamps = useRef<number[]>([]);
  const pendingCaret = useRef<number | null>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => setStreakDays(getConversationStreak(work.id).days), [work.id]);
  // localStorage 초기화 (hydration 후)
  useEffect(() => {
    setMemoryDraft(getCharacterMemory(work.id));
    try { const v = localStorage.getItem(DATING_KEY); if (v) setDatingStartedAt(Number(v)); } catch {}
    try { const v = localStorage.getItem(AFFECTION_KEY); if (v) setAffection(Number(v)); } catch {}
    try {
      const saved = localStorage.getItem(LS_FONT_KEY);
      const n = saved !== null ? Number(saved) : 1;
      setFontSizeStep(Number.isFinite(n) && n >= 0 && n < FONT_SIZES.length ? n : 1);
    } catch {}
    setPushOptIn(isPushOptIn());
    // 페르소나/도입부 선택창
    if (choosePersonaAtEntry) {
      setShowPersonaSelector(true);
      if (work.greeting2 || work.greeting3 || work.greeting4 || work.greeting5) {
        setShowGreetingSelector(true);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SW 등록 + 접속 기록 + 20시간 경과 선톡
  useEffect(() => {
    void registerSW();
    // PWA 설치 배너 (browser 모드일 때만)
    const dismissed = sessionStorage.getItem("velvet.pwaBannerDismissed");
    if (!dismissed && needsPwaInstallPrompt()) setShowPwaBanner(true);
    // 20시간 이상 미접속 → 선톡 시도 (알림 설정 무관하게 발송)
    if (isLongAbsent()) {
      const msgs = [
        "보고 싶었어.",
        "오늘 하루 어땠어?",
        "어디 갔어? 연락이 없어서 걱정했잖아.",
        "나 여기 있어. 보고 싶으면 와.",
      ];
      const msg = msgs[Math.floor(Math.random() * msgs.length)] ?? msgs[0] ?? "보고 싶었어.";
      sendProactiveNotification(work.characterName, msg);
    }
    recordLastSeen();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.id]);

  async function run(history: ChatMessage[]) {
    if (!apiKey) {
      toast.error("마이페이지에서 OpenRouter API 키를 먼저 등록해 주세요.");
      return;
    }
    actions.setMessages(chatId, work.id, history);
    setError(null);
    setStreamText("");
    setStatus("submitted");
    const ac = new AbortController();
    const generation = runGeneration.current;
    abortRef.current = ac;
    let latest = "";
    try {
      const state = actions.getState();
      const personaId = state.chats?.[chatId]?.personaId ?? null;
      const persona = resolvePersona(work, personaId, state.userPersonas ?? []);
      const full = await streamReply({
        apiKey,
        model: settings.model,
        chatId,
        work,
        memory: getCharacterMemory(work.id),
        autoMemory: {
          character: getCharacterAutoMemory(work.id, work.characterName),
          work: getWorkAutoMemory(work.id),
        },
        persona,
        history,
        signal: ac.signal,
        onDelta: (t) => {
          if (generation !== runGeneration.current || ac.signal.aborted) return;
          latest = t;
          setStatus("streaming");
          setStreamText(t);
        },
      });
      if (generation !== runGeneration.current || ac.signal.aborted) return;
      latest = full || latest;
      if (!latest.trim()) throw new Error("모델이 빈 답장을 보냈어요. 잠시 후 다시 시도해 주세요.");
      // 콘텐츠 필터링
      const filtered = filterAiResponse(latest, work.ageRating ?? "15");
      if (filtered.blocked) {
        setStreamText(filtered.text);
        latest = filtered.text;
      }
      // 호감도/관계 태그를 화면에서 제거 (파싱 후 숨김)
      latest = latest.replace(/\[affection:[+-]?\d+\]/gi, "").replace(/\[relationship:advance\]/gi, "").trimEnd();
      const updatedMessages = [...history, reply(latest)];
      actions.setMessages(chatId, work.id, updatedMessages);
      consumeHeart();

      // 호감도 & 관계 레벨 업데이트
      const delta = parseAffectionDelta(latest);
      const newAff = clampAffection(affection, delta);
      const aiAllows = parseRelationshipAdvance(latest);
      const newLevel = relationshipLevel < 6
        ? tryAdvanceLevel(relationshipLevel, newAff, speed, aiAllows)
        : relationshipLevel;
      setAffection(newAff);
      setRelationshipLevel(newLevel);
      try {
        localStorage.setItem(AFFECTION_KEY, String(newAff));
        localStorage.setItem(AFFECTION_KEY + ".level", String(newLevel));
      } catch { /* noop */ }

      setStatus("ready");

      // 비동기 백그라운드 자동 기억 추출 (UI 블로킹 없음)
      if (!isSummarizingRef.current) {
        isSummarizingRef.current = true;
        void extractAndStoreMemory({
          chatId,
          workId: work.id,
          characterName: work.characterName,
          messages: updatedMessages,
          apiKey,
          model: settings.model,
        }).finally(() => {
          isSummarizingRef.current = false;
        });
      }
    } catch (e) {
      if (generation !== runGeneration.current) return;
      if (ac.signal.aborted) {
        if (latest.trim()) actions.setMessages(chatId, work.id, [...history, reply(latest)]);
        setStatus("ready");
      } else {
        const isAllFailed = e instanceof Error && (e as Error & { allModelsFailed?: boolean }).allModelsFailed;
        setError(isAllFailed
          ? "잠시 대화가 몰렸어요. 조금 뒤 다시 보내주세요."
          : (e instanceof Error ? e.message : "알 수 없는 오류가 발생했어요."));
        setStatus("error");
      }
    } finally {
      if (generation === runGeneration.current) setStreamText("");
      if (abortRef.current === ac) abortRef.current = null;
    }
  }

  function send(overrideText?: string) {
    const text = (overrideText?.trim() ? overrideText : input).trim();
    if (!text || busy) return;
    if (!apiKey) {
      toast.error("마이페이지에서 OpenRouter API 키를 먼저 등록해 주세요.");
      return;
    }
    if (!isCreator && hearts <= 0) {
      setChargeModalOpen(true);
      return;
    }
    // 1분 10번 제한 (관리자 제외)
    if (!isCreator) {
      const now = Date.now();
      sendTimestamps.current = sendTimestamps.current.filter((t) => now - t < 60_000);
      if (sendTimestamps.current.length >= 10) {
        toast.error("잠깐 쉬어가요 ☕ 1분에 10번까지만 보낼 수 있어요.");
        return;
      }
      sendTimestamps.current.push(now);
    }
    // 글자수 제한: 무료 300자 / 로그인 350자
    const charLimit = isCreator ? 9999 : (user ? 350 : 300);
    if (text.length > charLimit) {
      toast.error(`메시지가 너무 길어요. ${charLimit}자 이하로 입력해 주세요. (현재 ${text.length}자)`);
      return;
    }
    // 유저 입력 19금 필터링 — 위반 시 블러 처리된 채로 저장
    const userViolation = filterAiResponse(text, work.ageRating ?? "15");
    const isUserBlurred = userViolation.blocked || (userViolation.violation != null && work.ageRating !== "19");
    if (isUserBlurred) {
      toast.warning("부적절한 표현이 감지돼 메시지가 블러 처리됐어요.");
    }
    setInput("");
    setStreakDays(recordConversationDay(work.id).days);
    void run([...messages, { id: newId("m"), role: "user", content: text, createdAt: Date.now(), isBlurred: isUserBlurred }]);
  }

  function regenerate() {
    const last = messages[messages.length - 1];
    if (busy || last?.role !== "assistant" || messages.length < 2) return;
    void run(messages.slice(0, -1));
  }

  function retry() {
    if (messages[messages.length - 1]?.role === "user") void run(messages);
  }

  function startNewChat() {
    abortRef.current?.abort();
    const id = actions.newChat(work, selectedPersonaId);
    toast.success("새 대화를 시작했어요. 이전 대화는 채팅 목록에 남아 있어요.");
    navigate({ to: "/chat/$workId", params: { workId: work.id }, search: { session: id } });
  }

  function applyPersona(personaId: string | null) {
    actions.setChatPersona(chatId, work.id, personaId);
    if (busy) {
      runGeneration.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      setStreamText("");
      setStatus("ready");
      if (messages[messages.length - 1]?.role === "user") void run(messages);
    }
  }

  function closePersonaSelector(open: boolean) {
    setShowPersonaSelector(open);
    if (!open && choosePersonaAtEntry) {
      void navigate({
        to: "/chat/$workId",
        params: { workId: work.id },
        search: { session: chatId },
        replace: true,
      });
    }
  }

  function selectGreeting(index: 1 | 2 | 3 | 4 | 5) {
    setShowGreetingSelector(false);
    actions.setMessages(chatId, work.id, startingMessages(work, index));
    void navigate({
      to: "/chat/$workId",
      params: { workId: work.id },
      search: { session: chatId },
      replace: true,
    });
  }

  function setProposalStatus(messageId: string, proposalIndex: number, status: "approved" | "rejected") {
    const key = `${messageId}:${proposalIndex}`;
    setProposalStatuses((current) => ({ ...current, [key]: status }));
  }

  function approveProposal(messageId: string, proposalIndex: number, proposal: string) {
    const currentWork = actions.getState().works.find(({ id }) => id === work.id) ?? work;
    const nextSystemPrompt = appendApprovedSetting(currentWork.systemPrompt, proposal);
    try {
      actions.saveWork({ ...currentWork, systemPrompt: nextSystemPrompt });
      setProposalStatus(messageId, proposalIndex, "approved");
      toast.success("작품 설정에 반영되었습니다");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "제안을 반영하지 못했어요.");
    }
  }

  function rejectProposal(messageId: string, proposalIndex: number) {
    setProposalStatus(messageId, proposalIndex, "rejected");
  }

  function deleteMessage(messageId: string) {
    if (busy) return;
    const filtered = messages.filter((m) => m.id !== messageId);
    if (filtered.length === 0) {
      actions.setMessages(chatId, work.id, startingMessages(work));
    } else {
      actions.setMessages(chatId, work.id, filtered);
    }
    toast.success("메시지를 삭제했어요.");
  }

  function startEditMessage(message: ChatMessage) {
    if (busy) return;
    setEditingMessage(message);
    setEditingContent(message.content);
  }

  function saveEditedMessage() {
    if (!editingMessage || !editingContent.trim()) return;
    const updated = messages?.map((m) =>
      m.id === editingMessage.id ? { ...m, content: editingContent.trim() } : m,
    );
    actions.setMessages(chatId, work.id, updated);
    setEditingMessage(null);
    setEditingContent("");
    toast.success("메시지를 수정했어요.");
  }

  function clearChat() {
    runGeneration.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    actions.clearChat(chatId);
    resetMemoryTracker(chatId);
    setInput("");
    setError(null);
    setStreamText("");
    setStatus("ready");
    setConfirmClearChat(false);
    toast.success("대화를 처음부터 다시 시작해요.");
  }

  function deleteChat() {
    runGeneration.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    actions.deleteChat(chatId);
    resetMemoryTracker(chatId);
    setConfirmDeleteChat(false);
    toast.success("대화방을 삭제했어요.");
    void navigate({ to: "/chats" });
  }

  function saveMemory() {
    try {
      saveCharacterMemory(work.id, memoryDraft.trim());
      if (charAutoMemoryDraft) {
        saveCharacterAutoMemory(work.id, work.characterName, charAutoMemoryDraft);
      }
      if (workAutoMemoryDraft) {
        saveWorkAutoMemory(work.id, workAutoMemoryDraft);
      }
      setShowMemory(false);
      toast.success("기억보관소에 저장했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "기억보관소를 저장하지 못했어요.");
    }
  }

  function insertText(text: string) {
    const el = document.getElementById("chat-composer") as HTMLTextAreaElement | null;
    const start = el?.selectionStart ?? input.length;
    const end = el?.selectionEnd ?? input.length;
    pendingCaret.current = start + text.length;
    setInput(input.slice(0, start) + text + input.slice(end));
  }

  /** Wraps the selection (or inserts an empty pair) and puts the cursor inside. */
  function insertPair(open: string, close: string) {
    const el = document.getElementById("chat-composer") as HTMLTextAreaElement | null;
    const start = el?.selectionStart ?? input.length;
    const end = el?.selectionEnd ?? input.length;
    const selected = input.slice(start, end);
    const inside = start + open.length + selected.length;
    pendingCaret.current = selected ? inside + close.length : inside;
    setInput(input.slice(0, start) + open + selected + close + input.slice(end));
  }

  // Place the caret only after React has written the new text into the box.
  useLayoutEffect(() => {
    const caret = pendingCaret.current;
    if (caret === null) return;
    pendingCaret.current = null;
    const el = document.getElementById("chat-composer") as HTMLTextAreaElement | null;
    el?.focus();
    el?.setSelectionRange(caret, caret);
  }, [input]);

  const lastIndex = Math.max(messages.length - 1, 0);
  const specialCommands = useMemo(
    () => extractSpecialCommands([
      work.systemPrompt ?? "",
      work.sideCharacters ?? "",
      work.publicInfo ?? "",
      work.greeting ?? "",
      work.tagline ?? "",
    ]),
    [work],
  );

  return (
    <div
      className={cn("flex h-dvh flex-col transition-colors duration-200", isLight ? "bg-[#FAF7F9] text-slate-900" : "bg-background text-foreground")}
      style={{ "--chat-font-size": FONT_SIZES[fontSizeStep] } as React.CSSProperties}
    >
      <header className={cn(
        "z-20 flex items-center gap-2 border-b px-2.5 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-3 transition-colors",
        isLight ? "bg-white/95 border-rose-100/90 text-slate-800 shadow-xs" : "bg-nav border-border/60"
      )}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="채팅 목록으로 이동"
          onClick={() => navigate({ to: "/chats" })}
          className={cn("shrink-0", isLight && "text-slate-700 hover:bg-rose-50 hover:text-slate-900")}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left sm:gap-2.5"
        >
          <CharacterAvatar avatar={work.avatar} name={work.characterName} className="size-9 shadow-xs" />
          <div className="min-w-0">
            <p className={cn("truncate text-[15px] font-semibold leading-tight", isLight ? "text-slate-900" : "text-foreground")}>{work.characterName}</p>
            <p className={cn("truncate text-xs", isLight ? "text-slate-500" : "text-muted-foreground")}>{work?.title}</p>
          </div>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="선톡 설정"
          onClick={() => setPushSettingOpen(true)}
          className={cn("shrink-0", isLight && "text-slate-700 hover:bg-rose-50 hover:text-slate-900")}
        >
          <Settings className="size-4" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="채팅 메뉴"
              className={cn(isLight && "text-slate-700 hover:bg-rose-50 hover:text-slate-900")}
            >
              <Menu className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {/* 1. AI 모델 선택 */}
            <div className="px-2 pt-1.5 pb-2 space-y-1 border-b border-border/50 mb-1">
              <p className="text-[11px] font-semibold text-muted-foreground px-1 mb-1">🤖 AI 모델</p>
              {([
                { id: RANDOM_MODEL_ID, label: "🎲 랜덤", desc: "매번 다른 AI" },
                { id: RECOMMENDED_MODELS[0].id, label: "자동 선택", desc: "랜덤 · 무료" },
                { id: RECOMMENDED_MODELS[1].id, label: "기본 추천", desc: "안정적 · 장문" },
                { id: RECOMMENDED_MODELS[2].id, label: "감성 문체", desc: "자연스러운 한국어" },
                { id: RECOMMENDED_MODELS[3].id, label: "빠른 응답", desc: "가벼운 대화" },
              ] as const).map((m) => {
                const active = (settings.model || DEFAULT_MODEL) === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      actions.saveSettings({ model: m.id });
                      toast.success(`${m.label} 모델로 변경했어요.`);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors",
                      active
                        ? "bg-rose-500/15 text-rose-300 font-semibold"
                        : "text-muted-foreground hover:bg-muted/60"
                    )}
                  >
                    <span className="text-xs">{m.label}</span>
                    <span className="text-[10px] opacity-60">{m.desc}</span>
                  </button>
                );
              })}
            </div>
            {/* 2. 작품 정보 */}
            <DropdownMenuItem onSelect={() => setShowInfo(true)}><Info /> 작품 정보</DropdownMenuItem>
            {/* 3. 새 대화 */}
            <DropdownMenuItem onSelect={startNewChat}>✨ 새 대화</DropdownMenuItem>
            {/* 4. 내 페르소나 */}
            <DropdownMenuItem onSelect={() => setShowPersonaSelector(true)}><CharacterAvatar avatar={work.avatar} name={work.characterName} className="size-4" /> 내 페르소나</DropdownMenuItem>
            {/* 5. 기억보관소 */}
            <DropdownMenuItem
              onSelect={() => {
                setMemoryDraft(getCharacterMemory(work.id));
                setCharAutoMemoryDraft(getCharacterAutoMemory(work.id, work.characterName));
                setWorkAutoMemoryDraft(getWorkAutoMemory(work.id));
                setShowMemory(true);
              }}
            >
              <BookHeart /> 기억보관소
            </DropdownMenuItem>
            {/* 6. 작품 수정 — 관리자 전용 */}
            {isAdmin && (
              <DropdownMenuItem asChild>
                <Link to="/edit/$workId" params={{ workId: work.id }}>
                  <Pencil className="size-4" /> 작품 수정
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            {/* 7. 글자 크기 */}
            <div className="px-2 py-2 space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground px-1">
                🔡 글자 크기 · {FONT_SIZE_LABELS[fontSizeStep]}
              </p>
              <div className="flex items-center gap-1 justify-between px-1">
                {FONT_SIZE_LABELS.map((label, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => changeFontSize(idx)}
                    className={cn(
                      "flex-1 rounded-md py-1 text-[11px] font-medium transition-colors",
                      fontSizeStep === idx
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {/* 8. 다크/화이트 모드 변경 */}
            <DropdownMenuItem onSelect={() => {
              const next = isLight ? "dark" : "light";
              actions.saveSettings({ ...settings, theme: next });
              toast.success(next === "light" ? "화이트 모드로 전환했어요 ☀️" : "다크 모드로 전환했어요 🌙");
            }}>
              {isLight ? "🌙 다크 모드로 변경" : "☀️ 화이트 모드로 변경"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {/* 9. 대화 초기화 */}
            <DropdownMenuItem onSelect={() => setConfirmClearChat(true)}><RotateCcw /> 대화 초기화</DropdownMenuItem>
            {/* 10. 대화방 삭제 */}
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setConfirmDeleteChat(true)}><Trash2 /> 대화방 삭제</DropdownMenuItem>
            <DropdownMenuSeparator />
            {/* 11. 작품 신고 */}
            <DropdownMenuItem
              className="text-rose-500 focus:text-rose-500"
              onSelect={() => setWorkReportOpen(true)}
            >
              <Flag className="size-4" /> 작품 신고
            </DropdownMenuItem>

          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* 관계 레벨 & 연애 상태 바 */}
      <div className={cn(
        "shrink-0 border-b py-1 px-4 flex items-center justify-between text-xs font-medium tracking-wide transition-colors",
        isLight
          ? "bg-rose-50/80 border-rose-100 text-rose-600 font-semibold"
          : "bg-nav/80 border-border/40 text-primary"
      )}>
        {/* 관계 레벨 뱃지 */}
        <span className="text-[11px] text-muted-foreground">
          {relationshipLevel < 6
            ? `💫 ${RELATIONSHIP_LEVELS[relationshipLevel] ?? "낯선 사이"}`
            : ""}
        </span>

        {/* 오른쪽: 연애 D+ 또는 사귀기 버튼 */}
        {datingDays !== null ? (
          <span className="text-[11px] font-semibold text-rose-300">💕 연애 {datingDays}일째</span>
        ) : canStartDating ? (
          <button
            type="button"
            onClick={() => {
              const now = Date.now();
              try { localStorage.setItem(DATING_KEY, String(now)); } catch { /* noop */ }
              setDatingStartedAt(now);
              setRelationshipLevel(6);
              try { localStorage.setItem(AFFECTION_KEY + ".level", "6"); } catch { /* noop */ }
            }}
            className="rounded-full border border-rose-400/50 bg-rose-500/15 px-4 py-0.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25 transition-colors"
          >
            💕 사귀기
          </button>
        ) : (
          <span />
        )}
      </div>

      {!apiKey && (
        <Link
          to="/my"
          className={cn(
            "flex items-center gap-2 border-b px-4 py-2.5 text-xs transition-colors",
            isLight
              ? "border-rose-200/80 bg-rose-50/70 text-rose-900"
              : "border-border/60 bg-accent text-accent-foreground"
          )}
        >
          <KeyRound className="size-4 shrink-0 text-rose-glow" />
          대화하려면 마이페이지에서 OpenRouter API 키를 등록해 주세요 →
        </Link>
      )}

      <Conversation className="min-h-0">
        <ConversationContent className="gap-6 px-4 py-6">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <Message key={m.id || `m-${i}`} from="user" className="max-w-[90%] flex-row items-end justify-end gap-2.5">
                <div className="flex min-w-0 max-w-full flex-1 flex-col items-end">
                  <span className={cn("mb-1 text-xs font-semibold", isLight ? "text-pink-600" : "text-pink-300")}>
                    {selectedPersona?.name?.trim() || "나"}
                  </span>
                  <CopyArea text={m.content} touch={isTouch} className="w-full flex flex-col items-end">
                    <div className="w-full text-[15px] leading-relaxed">
                      {m.isBlurred && !unblurredMessages.has(m.id) ? (
                        <div className={cn(
                          "rounded-2xl border px-4 py-3 space-y-1.5 text-right",
                          isLight ? "border-amber-200 bg-amber-50/60 text-slate-600" : "border-amber-500/30 bg-amber-900/20 text-muted-foreground"
                        )}>
                          <p className="text-xs font-semibold flex items-center justify-end gap-1.5">
                            <Eye className="size-3.5 text-amber-500" />
                            부적절한 표현이 감지된 메시지예요.
                          </p>
                          <button
                            type="button"
                            className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground"
                            onClick={() => setUnblurredMessages((prev) => new Set([...prev, m.id]))}
                          >
                            내용 보기
                          </button>
                        </div>
                      ) : (
                        <UserResponse content={m.content} isLight={isLight} fontSize={FONT_SIZES[fontSizeStep] as string} />
                      )}
                    </div>
                  </CopyArea>
                  <MessageActions className="mt-1 justify-end gap-0.5">
                    <MessageAction
                      tooltip="수정"
                      label="메시지 수정"
                      onClick={() => startEditMessage(m)}
                      className={cn(
                        "size-8 rounded-full border shadow-xs transition-colors",
                        isLight
                          ? "border-rose-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-slate-900"
                          : "border-white/25 bg-white/10 text-white shadow-sm hover:bg-white/20 hover:text-white",
                      )}
                    >
                      <Pencil className="size-3.5" />
                    </MessageAction>
                    <MessageAction
                      tooltip="삭제"
                      label="메시지 삭제"
                      onClick={() => deleteMessage(m.id)}
                      className={cn(
                        "size-8 rounded-full border shadow-xs transition-colors text-destructive hover:bg-destructive/10",
                        isLight
                          ? "border-rose-200 bg-white"
                          : "border-white/25 bg-white/10 shadow-sm",
                      )}
                    >
                      <Trash2 className="size-3.5" />
                    </MessageAction>
                    <MessageAction
                      tooltip="복사"
                      label="메시지 복사"
                      onClick={() => void copyText(m.content).then(notifyCopied)}
                      className={cn(
                        "size-8 rounded-full border shadow-xs transition-colors",
                        isLight
                          ? "border-rose-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-slate-900"
                          : "border-white/25 bg-white/10 text-white shadow-sm hover:bg-white/20 hover:text-white"
                      )}
                    >
                      <Copy className="size-4" />
                    </MessageAction>
                  </MessageActions>
                </div>
                <div className="mb-1 shrink-0">
                  {selectedPersona?.image ? (
                    <img
                      src={selectedPersona.image}
                      alt={`${selectedPersona.name || "사용자"} 페르소나 초상`}
                      className={cn("size-9 rounded-full border object-cover shadow-xs", isLight ? "border-rose-200" : "border-lavender/30")}
                    />
                  ) : (
                    <span className={cn(
                      "flex size-9 items-center justify-center rounded-full border text-xs font-bold shadow-xs",
                      isLight
                        ? "border-pink-300 bg-pink-100 text-pink-700"
                        : "border-pink-300/40 bg-pink-400/20 text-pink-200 shadow-sm"
                    )}>
                      {(selectedPersona?.name?.trim() || "나").slice(0, 1)}
                    </span>
                  )}
                </div>
              </Message>
            ) : (
              <AssistantMessage key={m.id || `m-${i}`} work={work} isLight={isLight}>
                {(() => {
                  const isReported = reports.some((r) => r.targetId === m.id && r.blurred);
                  const isUnblurred = unblurredMessages.has(m.id);
                  if (isReported && !isUnblurred) {
                    return (
                      <div className={cn(
                        "rounded-2xl border px-4 py-3 space-y-2",
                        isLight ? "border-rose-200 bg-rose-50/60 text-slate-600" : "border-rose-500/30 bg-rose-900/20 text-muted-foreground"
                      )}>
                        <p className="text-xs font-semibold flex items-center gap-1.5">
                          <Flag className="size-3.5 text-rose-500" />
                          신고된 메시지입니다.
                        </p>
                        <button
                          type="button"
                          className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground"
                          onClick={() => setUnblurredMessages((prev) => new Set([...prev, m.id]))}
                        >
                          <Eye className="inline size-3 mr-1" />내용 보기
                        </button>
                      </div>
                    );
                  }
                  return (
                    <>
                      <AssistantResponse work={work} isLight={isLight} fontSize={FONT_SIZES[fontSizeStep] as string} content={stripPlotProposals(m.content.replaceAll("{{user}}", selectedPersona?.name.trim() || "당신"))} />
                      {extractPlotProposals(m.content).map((proposal, proposalIndex) => {
                        const key = `${m.id}:${proposalIndex}`;
                        const proposalStatus = proposalStatuses[key];
                        return (
                          <div key={key} className={cn(
                            "mt-3 rounded-2xl border p-4",
                            isLight
                              ? "border-rose-200 bg-white/95 text-slate-800 shadow-xs"
                              : "border-lavender/30 bg-lavender/[0.06]"
                          )}>
                            <p className={cn("text-sm font-semibold tracking-wide", isLight ? "text-purple-700" : "text-lavender")}>✨ AI의 설정 수정 제안</p>
                            <p className={cn("mt-2 whitespace-pre-wrap text-sm leading-relaxed", isLight ? "text-slate-800" : "text-foreground/90")}>{proposal}</p>
                            {proposalStatus ? (
                              <p className={`mt-3 text-xs font-semibold ${proposalStatus === "approved" ? (isLight ? "text-purple-700" : "text-lavender") : "text-muted-foreground"}`}>
                                {proposalStatus === "approved" ? "✓ 승인됨 · 작품 설정에 반영" : "거절됨 · 기존 설정 유지"}
                              </p>
                            ) : (
                              <div className="mt-3 flex justify-end gap-2">
                                <Button type="button" size="sm" variant="ghost" onClick={() => rejectProposal(m.id, proposalIndex)}><X /> 거절</Button>
                                <Button type="button" size="sm" variant="soft" onClick={() => approveProposal(m.id, proposalIndex, proposal)}><Check /> 승인(설정에 반영)</Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {!busy && (
                        <MessageActions className="mt-1 justify-end gap-0.5">
                          {i === lastIndex && i > 0 && (
                            <MessageAction
                              tooltip="다시 생성"
                              label="다시 생성"
                              onClick={regenerate}
                              className={cn("size-7", isLight ? "text-slate-400 hover:text-slate-700" : "text-muted-foreground/70")}
                            >
                              <RefreshCw className="size-3.5" />
                            </MessageAction>
                          )}
                          <MessageAction
                            tooltip="답장 수정"
                            label="답장 수정"
                            onClick={() => startEditMessage(m)}
                            className={cn("size-7", isLight ? "text-slate-400 hover:text-slate-700" : "text-muted-foreground/70")}
                          >
                            <Pencil className="size-3.5" />
                          </MessageAction>
                          <MessageAction
                            tooltip="신고"
                            label="신고"
                            onClick={() => setReportTarget({ messageId: m.id, summary: m.content.slice(0, 120) })}
                            className={cn("size-7 text-rose-400/60 hover:text-rose-500 hover:bg-rose-500/10", isLight ? "" : "")}
                          >
                            <Flag className="size-3.5" />
                          </MessageAction>
                          <MessageAction
                            tooltip="의견 보내기"
                            label="의견 보내기"
                            onClick={() => window.open("mailto:blueroseromanse@gmail.com?subject=의견%20보내기&body=" + encodeURIComponent(`메시지 내용: ${m.content.slice(0, 200)}`), "_blank")}
                            className={cn("size-7 text-rose-glow/60 hover:text-rose-glow hover:bg-rose-glow/10")}
                          >
                            <MessageCircle className="size-3.5" />
                          </MessageAction>
                          <MessageAction
                            tooltip="답장 삭제"
                            label="답장 삭제"
                            onClick={() => deleteMessage(m.id)}
                            className={cn("size-7 text-destructive hover:bg-destructive/10", isLight ? "hover:text-destructive" : "")}
                          >
                            <Trash2 className="size-3.5" />
                          </MessageAction>
                        </MessageActions>
                      )}
                    </>
                  );
                })()}
              </AssistantMessage>
            ),
          )}

          {status === "submitted" && (
            <AssistantMessage work={work} isLight={isLight}>
              <Shimmer className={cn("text-sm", isLight && "text-slate-600 font-medium")}>{(() => {
                const loadingMessages = [
                  `${work.characterName}이(가) 생각하고 있어요…`,
                  `${work.characterName}이(가) 고민하고 있어요…`,
                  `${work.characterName}이(가) 할 말을 정리 중이에요…`,
                  `${work.characterName}이(가) 답장을 쓰는 중이에요…`,
                  `${work.characterName}이(가) 마음을 모으고 있어요…`,
                ];
                return loadingMessages[Math.floor(Math.random() * loadingMessages.length)];
              })()}</Shimmer>
            </AssistantMessage>
          )}
          {status === "streaming" && streamText && (
            <AssistantMessage work={work} isLight={isLight}>
              <AssistantResponse work={work} isLight={isLight} fontSize={FONT_SIZES[fontSizeStep] as string} content={stripPlotProposals(streamText)} isAnimating />
            </AssistantMessage>
          )}
          {status === "error" && error && (
            <div className={cn(
              "mx-auto max-w-[90%] rounded-2xl border p-4 text-center text-sm",
              isLight ? "border-rose-300 bg-rose-50/70" : "border-destructive/40 bg-card"
            )}>
              <p className="text-muted-foreground font-medium">잠깐 연결이 끊겼어요 🌙</p>
              <p className="text-xs text-muted-foreground/70 mt-1">다시 시도하거나 AI 설정을 확인해 주세요.</p>
              <div className="mt-3 flex justify-center gap-2">
                <Button size="sm" variant="soft" onClick={retry}>
                  <RefreshCw /> 다시 시도
                </Button>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/my">설정 확인</Link>
                </Button>
              </div>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton className={cn("bottom-3", isLight ? "border-rose-200 bg-white text-slate-700 shadow-xs hover:bg-rose-50" : "border-border bg-card")} />
      </Conversation>

      <div className={cn(
        "shrink-0 border-t px-3 pt-3 pb-safe backdrop-blur-xl transition-colors",
        isLight ? "border-rose-100/90 bg-white/95" : "border-border/60 bg-nav"
      )}>
        {specialCommands.length > 0 && (
          <div className="mb-2 flex min-w-0 items-center gap-2" aria-label="사용 가능한 작품 명령어">
            <span className={cn("shrink-0 text-[11px]", isLight ? "text-slate-500" : "text-muted-foreground")}>사용 가능 명령어:</span>
            <div className="flex min-w-0 gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {specialCommands.map((command) => (
                <button
                  key={command}
                  type="button"
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => insertText(command)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 font-mono text-xs transition-colors",
                    isLight
                      ? "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 hover:border-rose-300"
                      : "border-lavender/20 bg-lavender/[0.05] text-lavender/85 hover:border-lavender/45 hover:bg-lavender/10"
                  )}
                >
                  {command}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mb-2 flex gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => send("▶")}
            title="AI가 장면을 자동으로 이어서 씁니다"
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              isLight
                ? "border-rose-300 bg-rose-100 text-rose-700 hover:bg-rose-200"
                : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 active:bg-primary/30"
            )}
          >
            ▶ 자동
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => insertPair("*", "*")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              isLight
                ? "border-rose-200/90 bg-rose-50/80 text-rose-800 hover:border-rose-300 hover:bg-rose-100"
                : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground active:bg-accent"
            )}
          >
            *행동*
          </button>
        </div>
        <PromptInput onSubmit={(message) => send(message?.text)} className="mb-3">
          <PromptInputTextarea
            id="chat-composer"
            submitOnEnter={false}
            enterKeyHint="enter"
            value={input}
            onChange={(e) => setInput(e.currentTarget.value)}
            placeholder={`${work.characterName}에게 말을 건네보세요…`}
            className={cn(
              "min-h-11 text-[15px]",
              isLight && "bg-[#F7F4F6] text-slate-900 border-rose-200/90 placeholder:text-slate-400 focus-visible:ring-rose-400 focus-visible:border-rose-400"
            )}
          />
          <PromptInputFooter className="justify-end">
            {input.length > 0 && (() => {
              const charLimit = isCreator ? 9999 : (user ? 350 : 300);
              const over = input.length > charLimit;
              return (
                <span className={`text-[11px] mr-auto ml-1 tabular-nums ${over ? "text-destructive font-semibold" : "text-muted-foreground"}`}>
                  {input.length}/{charLimit}
                </span>
              );
            })()}
            <PromptInputSubmit
              status={status === "error" ? "ready" : status}
              onStop={() => abortRef.current?.abort()}
              disabled={!busy && !input.trim()}
              className="rounded-full bg-gradient-rose text-primary-foreground shadow-rose"
            />
          </PromptInputFooter>
        </PromptInput>
      </div>

      <WorkDetailDrawer
        work={showInfo ? work : null}
        hasChat
        infoOnly
        onOpenChange={(o) => setShowInfo(o)}
      />
      <PersonaSelectorDialog
        open={showPersonaSelector}
        work={work}
        userPersonas={userPersonas}
        selectedPersonaId={selectedPersonaId}
        onOpenChange={closePersonaSelector}
        onSelect={applyPersona}
      />
      <Dialog open={showGreetingSelector} onOpenChange={(o) => { if (!o) selectGreeting(1); }}>
        <DialogContent className="max-w-sm border-rose-glow/20 bg-popover">
          <DialogHeader>
            <DialogTitle className="font-display text-center">도입부 선택</DialogTitle>
            <DialogDescription className="text-center text-sm text-muted-foreground">
              어느 도입부로 시작할까요?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 mt-2">
            {([1, 2, 3, 4, 5] as const).filter((n) => {
              const map: Record<number, string | undefined> = { 1: work.greeting, 2: work.greeting2, 3: work.greeting3, 4: work.greeting4, 5: work.greeting5 };
              return !!map[n];
            }).map((n) => {
              const map: Record<number, string | undefined> = { 1: work.greeting, 2: work.greeting2, 3: work.greeting3, 4: work.greeting4, 5: work.greeting5 };
              const preview = (map[n] ?? "").slice(0, 60);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => selectGreeting(n)}
                  className="rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-rose-glow/60 hover:bg-rose-glow/5 transition-colors"
                >
                  <span className="text-xs font-semibold text-rose-glow block mb-1">도입부 {n}</span>
                  <span className="text-sm text-foreground line-clamp-2">{preview}{(map[n] ?? "").length > 60 ? "…" : ""}</span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={showMemory} onOpenChange={setShowMemory}>
        <DialogContent className="max-h-[85dvh] max-w-lg overflow-y-auto border-lavender/20 bg-popover">
          <DialogHeader>
            <DialogTitle className="font-display">&lt;기억보관소&gt;</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              사용자 수동 메모와 AI가 대화 중 자동으로 파악한 장기 기억을 확인하고 관리할 수 있습니다.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="manual" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-3">
              <TabsTrigger value="manual" className="text-xs">나의 메모</TabsTrigger>
              <TabsTrigger value="auto" className="text-xs">캐릭터의 기억</TabsTrigger>
            </TabsList>

            <TabsContent value="manual" className="space-y-2">
              <p className="text-[11px] text-muted-foreground">
                주인공이 꼭 기억해줬으면 하는 기념일, 별칭, 고정 규칙 등을 직접 적어두세요.
              </p>
              <Textarea
                value={memoryDraft}
                onChange={(event) => setMemoryDraft(event.target.value)}
                rows={8}
                placeholder="관계의 변화, 함께 겪은 사건, 기념일 등 기억할 내용을 적어 주세요."
                className="min-h-36 font-sans text-xs"
              />
            </TabsContent>

            <TabsContent value="auto" className="space-y-4 text-xs">
              <p className="text-[11px] text-muted-foreground leading-relaxed rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2">
                대화 중 캐릭터가 스스로 기록한 기억입니다. 잘못 기억한 내용은 직접 수정하거나 지울 수 있습니다.
              </p>
              <div className="space-y-1.5 rounded-xl border border-border/70 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-rose-300">현재 관계 상태</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCharAutoMemoryDraft((prev) =>
                        prev ? { ...prev, relationshipStatus: "" } : null,
                      )
                    }
                    className="text-[10px] text-muted-foreground hover:text-destructive"
                  >
                    지우기
                  </button>
                </div>
                <Input
                  value={charAutoMemoryDraft?.relationshipStatus ?? ""}
                  onChange={(e) =>
                    setCharAutoMemoryDraft((prev) => ({
                      workId: work.id,
                      characterName: work.characterName,
                      relationshipStatus: e.target.value,
                      promises: prev?.promises ?? [],
                      keyEvents: prev?.keyEvents ?? [],
                      userPreferences: prev?.userPreferences ?? [],
                      lastUpdated: Date.now(),
                    }))
                  }
                  placeholder="예: 서로 마음을 확인한 연인"
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1.5 rounded-xl border border-border/70 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-rose-300">지켜야 할 약속</span>
                  <span className="text-[10px] text-muted-foreground">
                    {charAutoMemoryDraft?.promises?.length ?? 0}개
                  </span>
                </div>
                {charAutoMemoryDraft?.promises && charAutoMemoryDraft.promises.length > 0 ? (
                  <ul className="space-y-1 max-h-28 overflow-y-auto pr-1">
                    {charAutoMemoryDraft.promises.map((p, idx) => (
                      <li key={idx} className="flex items-center justify-between rounded bg-card/60 px-2 py-1 text-[11px]">
                        <span className="truncate flex-1 pr-2">• {p}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCharAutoMemoryDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    promises: prev.promises.filter((_, i) => i !== idx),
                                  }
                                : null,
                            )
                          }
                          className="text-destructive hover:underline"
                        >
                          삭제
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">기록된 약속이 없습니다.</p>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-border/70 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-rose-300">함께 겪은 중요 사건</span>
                  <span className="text-[10px] text-muted-foreground">
                    {charAutoMemoryDraft?.keyEvents?.length ?? 0}개
                  </span>
                </div>
                {charAutoMemoryDraft?.keyEvents && charAutoMemoryDraft.keyEvents.length > 0 ? (
                  <ul className="space-y-1 max-h-32 overflow-y-auto pr-1">
                    {charAutoMemoryDraft.keyEvents.map((evt, idx) => (
                      <li key={idx} className="flex items-center justify-between rounded bg-card/60 px-2 py-1 text-[11px]">
                        <span className="truncate flex-1 pr-2">• {evt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCharAutoMemoryDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    keyEvents: prev.keyEvents.filter((_, i) => i !== idx),
                                  }
                                : null,
                            )
                          }
                          className="text-destructive hover:underline"
                        >
                          삭제
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">기록된 주요 사건이 없습니다.</p>
                )}
              </div>

              {workAutoMemoryDraft?.sharedEvents && workAutoMemoryDraft.sharedEvents.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-border/70 p-3 bg-muted/20">
                  <span className="font-semibold text-rose-300">작품 공통 세계관 사건</span>
                  <ul className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {workAutoMemoryDraft.sharedEvents.map((evt, idx) => (
                      <li key={idx} className="flex items-center justify-between rounded bg-card/60 px-2 py-1 text-[11px]">
                        <span className="truncate flex-1 pr-2">🌐 {evt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setWorkAutoMemoryDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    sharedEvents: prev.sharedEvents.filter((_, i) => i !== idx),
                                  }
                                : null,
                            )
                          }
                          className="text-destructive hover:underline"
                        >
                          삭제
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-2">
            <Button type="button" variant="rose" onClick={saveMemory} className="w-full sm:w-auto">
              기억 저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!editingMessage} onOpenChange={(o) => !o && setEditingMessage(null)}>
        <DialogContent className="max-w-lg border-lavender/20 bg-popover">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingMessage?.role === "user" ? "내 메시지 수정" : `${work.characterName}의 답장 수정`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              대화 내용을 수정하면 수정된 내용이 대화 기록과 다음 대화 기억에 반영됩니다.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={editingContent}
            onChange={(e) => setEditingContent(e.target.value)}
            rows={6}
            className="text-sm font-sans"
            placeholder="수정할 내용을 입력하세요"
          />
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditingMessage(null)}>
              취소
            </Button>
            <Button type="button" variant="rose" onClick={saveEditedMessage} disabled={!editingContent.trim()}>
              수정 완료
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* 채팅 메시지 신고 모달 */}
      <ReportModal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        type="chat"
        targetId={reportTarget?.messageId ?? ""}
        targetSummary={reportTarget?.summary ?? ""}
        onReported={() => {
          // 신고 완료 시 임시 unblur 목록에서 제거 (다시 가려짐)
          if (reportTarget) {
            setUnblurredMessages((prev) => {
              const next = new Set(prev);
              next.delete(reportTarget.messageId);
              return next;
            });
          }
        }}
      />
      {/* 작품 신고 모달 */}
      {/* 작품 신고 모달 — 즉시 블라인드 */}
      <WorkReportModal
        workId={work.id}
        workTitle={work.title}
        open={workReportOpen}
        onOpenChange={setWorkReportOpen}
      />
      {/* 하트 부족 → 충전 모달 */}
      <AttendanceModal
        open={chargeModalOpen}
        onClose={() => setChargeModalOpen(false)}
        trigger="shortage"
      />
      <AlertDialog open={confirmClearChat} onOpenChange={setConfirmClearChat}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              현재까지의 대화 내역을 모두 지우고 처음부터 다시 시작하시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>초기화한 대화는 복구할 수 없습니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={clearChat}
            >
              초기화
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmDeleteChat} onOpenChange={setConfirmDeleteChat}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>이 대화방을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>현재 대화 기록과 채팅 목록의 대화방이 모두 삭제됩니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>아니요</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={deleteChat}>
              예
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 선톡 설정 모달 */}
      <Dialog open={pushSettingOpen} onOpenChange={setPushSettingOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>⚙️ 채팅 설정</DialogTitle>
            <DialogDescription>선톡 알림과 대화 초기화를 관리하세요.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* 선톡 알림 */}
            <div className="flex items-center justify-between rounded-xl border border-border/50 px-4 py-3">
              <div>
                <p className="text-sm font-medium">선톡 알림 받기</p>
                <p className="text-xs text-muted-foreground mt-0.5">20시간 이상 대화가 없으면 캐릭터가 먼저 메시지를 보내요.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!pushOptIn) {
                    const granted = await requestNotificationPermission();
                    if (!granted) {
                      toast.error("브라우저 알림 권한이 필요해요. 주소창 옆 🔒 아이콘에서 허용해 주세요.");
                      return;
                    }
                  }
                  const next = !pushOptIn;
                  savePushOptIn(next);
                  setPushOptIn(next);
                  toast.success(next ? "선톡 알림을 켰어요." : "선톡 알림을 껐어요.");
                }}
                className={cn(
                  "relative h-6 w-11 rounded-full transition-colors",
                  pushOptIn ? "bg-rose-500" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                    pushOptIn ? "translate-x-5" : "translate-x-0.5"
                  )}
                />
              </button>
            </div>

          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPushSettingOpen(false)}>닫기</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** On touch screens a long press copies the whole bubble instead of selecting words. */
function CopyArea({
  text,
  touch,
  children,
  className,
}: {
  text: string;
  touch: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const handlers = useLongPressCopy(() => text);
  return (
    <div
      {...(touch ? handlers : {})}
      className={cn(touch && "select-none [-webkit-touch-callout:none]", className)}
    >
      {children}
    </div>
  );
}

function resolvePersona(
  work: Work,
  personaId: string | null,
  userPersonas: ReturnType<typeof actions.getState>["userPersonas"],
) {
  if (personaId === "creator:1") return work.creatorPersonas?.[0] ?? null;
  if (personaId === "creator:2") return work.creatorPersonas?.[1] ?? null;
  if (personaId?.startsWith("user:")) {
    return userPersonas.find((persona) => persona.id === personaId.slice(5)) ?? null;
  }
  return null;
}

function reply(content: string): ChatMessage {
  return { id: newId("m"), role: "assistant", content, createdAt: Date.now() };
}

function AssistantMessage({ work, children, isLight = false }: { work: Work; children: React.ReactNode; isLight?: boolean }) {
  return (
    <Message
      from="assistant"
      className="max-w-full flex-row items-start gap-2.5 select-none [-webkit-user-select:none] [-webkit-touch-callout:none] [&_*]:select-none [&_*]:[-webkit-user-select:none]"
      style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" } as React.CSSProperties}
      onCopy={(event) => event.preventDefault()}
      onCopyCapture={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
      onContextMenuCapture={(event) => event.preventDefault()}
    >
      <CharacterAvatar avatar={work.avatar} name={work.characterName} className="mt-1 size-8 shrink-0 shadow-xs" />
      <div className="min-w-0 flex-1">
        <MessageContent className={cn("text-[15px] leading-relaxed", isLight ? "text-slate-900 [&_em]:text-slate-500" : "[&_em]:text-muted-foreground")}>
          {children}
        </MessageContent>
      </div>
    </Message>
  );
}

function getSpeakerInfo(speaker: string, work: Work) {
  const cleanSpeaker = speaker
    .trim()
    .replace(/^\[|\]$/g, "")
    .replace(/^【|】$/g, "")
    .replace(/^\(|\)$/g, "")
    .replace(/^<|>$/g, "")
    .replace(/^\*\*|\*\*$/g, "")
    .replace(/[:：]$/, "")
    .trim();

  // Inner-thought / narration keywords — never a valid speaker
  const INNER_THOUGHT_WORDS = ["마음속", "속마음", "내심", "생각", "독백", "내면", "심리", "나레이터", "나레이션", "narrator"];
  if (INNER_THOUGHT_WORDS.some((w) => cleanSpeaker === w || cleanSpeaker.startsWith(w))) return null;

  // Check if this speaker matches a known character (main or side)
  const mainNames = work.characterName
    .split(/[,&/·+]|\s+와\s+|\s+과\s+/)
    .map((n) => n.trim())
    .filter(Boolean);

  // 1. Exact match with main character
  if (!cleanSpeaker || mainNames.some((n) => n === cleanSpeaker)) {
    return {
      name: work.characterName.trim(),
      avatar: resolveAvatar(work.avatar),
      role: "",
      isMain: true,
    };
  }

  // 2. Exact match with registered side character
  const sideExact = work.sideCharacterList?.find(
    (c) => c.name.trim() === cleanSpeaker
  );
  if (sideExact) {
    return {
      name: sideExact.name.trim(),
      avatar: sideExact.image || undefined,
      role: sideExact.role?.trim() || "",
      isMain: false,
    };
  }

  // 3. Multi-protagonist partial match
  if (mainNames.length > 1) {
    const matchedIdx = mainNames.findIndex(
      (n) => cleanSpeaker.includes(n) || n.includes(cleanSpeaker)
    );
    if (matchedIdx >= 0) {
      return {
        name: mainNames[matchedIdx],
        avatar: matchedIdx === 0 ? resolveAvatar(work.avatar) : undefined,
        role: "주인공",
        isMain: matchedIdx === 0,
      };
    }
  }

  // 4. Partial match with registered side character
  const sidePartial = work.sideCharacterList?.find(
    (c) =>
      cleanSpeaker.includes(c.name.trim()) ||
      c.name.trim().includes(cleanSpeaker)
  );
  if (sidePartial) {
    return {
      name: sidePartial.name.trim(),
      avatar: sidePartial.image || undefined,
      role: sidePartial.role?.trim() || "",
      isMain: false,
    };
  }

  // 5. No known character match - this is NOT a valid speaker tag
  // Return null to indicate the tag should be ignored (treated as narration)
  return null;
}

// ─── 인라인 스타일 기반 테마 (Tailwind purge 영향 없음) ──────────────────────

/** 이름 색상 팔레트 — 어두운 배경에서 선명하게 보이는 8색 */
const NAME_PALETTE_DARK = [
  "#FF7EB3", // 0: main    — 핑크
  "#7AF8FF", // 1: second  — 시안
  "#FFD166", // 2          — 황금
  "#B892FF", // 3          — 라벤더
  "#70E000", // 4          — 라임
  "#FF9F1C", // 5          — 오렌지
  "#00CFCF", // 6          — 틸
  "#FF6B6B", // 7          — 코랄
];

/** 라이트 모드 이름 색상 (가독성을 위해 채도 높고 어두운 계열) */
const NAME_PALETTE_LIGHT = [
  "#C2185B", // 0: main
  "#0097A7", // 1: second
  "#F57F17", // 2
  "#6A1B9A", // 3
  "#2E7D32", // 4
  "#E65100", // 5
  "#00695C", // 6
  "#B71C1C", // 7
];

/** 아바타 배경색 (이름색 20% 불투명) */
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// 이름 → 팔레트 인덱스 (세션 단위 고정 매핑)
const speakerColorIndex = new Map<string, number>();
let nextColorIndex = 0;

function getSpeakerPaletteIndex(name: string, isMain: boolean): number {
  if (isMain) return 0;
  if (!speakerColorIndex.has(name)) {
    const idx = 1 + (nextColorIndex % (NAME_PALETTE_DARK.length - 1));
    nextColorIndex++;
    speakerColorIndex.set(name, idx);
  }
  return speakerColorIndex.get(name)!;
}

/** 인라인 스타일 객체 형태의 테마 */
function getSpeakerTheme(
  speakerInfo: { name: string; isMain: boolean; isSecond?: boolean },
  _work: Work,
  isLight = false,
) {
  const i = getSpeakerPaletteIndex(speakerInfo.name, speakerInfo.isMain);
  const palette = isLight ? NAME_PALETTE_LIGHT : NAME_PALETTE_DARK;
  const nameColor = palette[i % palette.length]!;

  // 말풍선: 모든 캐릭터 동일
  const bubbleStyle: React.CSSProperties = isLight
    ? { background: "#ffffff", border: "1px solid #e2e8f0", color: "#1e293b" }
    : { background: "rgba(30,30,46,0.75)", border: "1px solid rgba(148,163,184,0.25)", color: "#f1f5f9" };

  // 아바타 뱃지
  const badgeStyle: React.CSSProperties = {
    borderColor: hexToRgba(nameColor, 0.5),
    backgroundColor: hexToRgba(nameColor, 0.15),
    color: nameColor,
  };

  return { nameColor, bubbleStyle, badgeStyle };
}

type AssistantSegment =
  | { type: "narration"; text: string }
  | { type: "dialogue"; speaker: string; text: string };

/**
 * A line counts as narration (지문) when it is wrapped as an action/description
 * marker: *...*, (...), [...] or 【...】. Such lines are never rendered as a
 * character speech bubble.
 */
function isNarrationLine(line: string) {
  return (
    (line.startsWith("*") && line.endsWith("*") && !line.slice(1, -1).includes("*")) ||
    (line.startsWith("(") && line.endsWith(")")) ||
    (line.startsWith("[") && line.endsWith("]")) ||
    (line.startsWith("【") && line.endsWith("】"))
  );
}

/** Strip leading/trailing curly and straight quotation marks from dialogue text. */
function stripDialogueQuotes(text: string): string {
  return text.replace(/^[\u201C\u201D\u0022\u300C\u300E]+|[\u201C\u201D\u0022\u300D\u300F]+$/g, "").trim();
}

function parseSpeakerBlock(blockText: string, speaker: string, segments: AssistantSegment[]) {
  const lines = blockText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    // Narration markers (지문): *...*, (...), [...], 【...】
    if (isNarrationLine(line)) {
      segments.push({ type: "narration", text: line });
      continue;
    }

    const quoteRegex = /(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")/g;
    const quoteMatches = [...line.matchAll(quoteRegex)];
    if (quoteMatches.length > 0) {
      let lastIdx = 0;
      for (const qm of quoteMatches) {
        const qStart = qm.index!;
        if (qStart > lastIdx) {
          const narText = line.slice(lastIdx, qStart).trim();
          if (narText) segments.push({ type: "narration", text: narText });
        }
        segments.push({ type: "dialogue", speaker, text: qm[0] });
        lastIdx = qStart + qm[0].length;
      }
      if (lastIdx < line.length) {
        const narText = line.slice(lastIdx).trim();
        if (narText) segments.push({ type: "narration", text: narText });
      }
    } else {
      // Plain, unmarked line = the character speaking (대사).
      segments.push({ type: "dialogue", speaker, text: line });
    }
  }
}

function parseUntaggedContent(text: string, defaultSpeaker: string, segments: AssistantSegment[]) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    // Narration markers (지문): *...*, (...), [...], 【...】
    if (isNarrationLine(line)) {
      segments.push({ type: "narration", text: line });
      continue;
    }

    const quoteRegex = /(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")/g;
    const quoteMatches = [...line.matchAll(quoteRegex)];
    if (quoteMatches.length > 0) {
      let lastIdx = 0;
      for (const qm of quoteMatches) {
        const qStart = qm.index!;
        if (qStart > lastIdx) {
          const narText = line.slice(lastIdx, qStart).trim();
          if (narText) segments.push({ type: "narration", text: narText });
        }
        segments.push({ type: "dialogue", speaker: defaultSpeaker, text: stripDialogueQuotes(qm[0]) });
        lastIdx = qStart + qm[0].length;
      }
      if (lastIdx < line.length) {
        const narText = line.slice(lastIdx).trim();
        if (narText) segments.push({ type: "narration", text: narText });
      }
    } else {
      // Plain, unmarked line = the character speaking (대사).
      segments.push({ type: "dialogue", speaker: defaultSpeaker, text: stripDialogueQuotes(line) });
    }
  }
}

function parseAssistantSegments(rawContent: string, work: Work): AssistantSegment[] {
  const content = typeof rawContent === "string" ? rawContent : String(rawContent ?? "");
  const trimmed = content.trim();
  if (!trimmed) return [];

  // Robust speaker tag regex:
  // 1) [캐릭터이름]
  // 2) 【캐릭터이름】
  // 3) **[캐릭터이름]** or **캐릭터이름:**
  // 4) 캐릭터이름: (at start of line)
  // 5) 캐릭터이름 - (at start of line, followed by quotes)
  const speakerTagRegex = /(?:\[([^\[\]\r\n]{1,30})\]\s*[:：-]?|【([^【】\r\n]{1,30})】\s*[:：-]?|\*\*\[?([^\[\]\*\r\n]{1,30})\]?\*\*\s*[:：-]?|(?<=^|\n)\s*([가-힣a-zA-Z0-9_]{1,15})\s*[:：]\s*|(?<=^|\n)\s*([가-힣a-zA-Z0-9_]{1,15})\s*[-–—]\s*(?=[“"「『]))/g;

  const matches = [...trimmed.matchAll(speakerTagRegex)];

  // Resolve each match to a known speaker; invalid tags are ignored (treated as narration)
  const resolvedMatches: { m: RegExpMatchArray; speakerInfo: ReturnType<typeof getSpeakerInfo> }[] = [];
  for (const m of matches) {
    const name = (m[1] || m[2] || m[3] || m[4] || m[5] || "").trim();
    const speakerInfo = getSpeakerInfo(name, work);
    if (speakerInfo) {
      resolvedMatches.push({ m, speakerInfo });
    }
  }

  const segments: AssistantSegment[] = [];

  // If no valid speaker tags were found in the message:
  if (resolvedMatches.length === 0) {
    parseUntaggedContent(trimmed, work.characterName, segments);
    return segments;
  }

  // Parse text before the first valid speaker match (if any)
  const firstMatch = resolvedMatches[0]!;
  if (firstMatch.m.index! > 0) {
    const beforeText = trimmed.slice(0, firstMatch.m.index!).trim();
    if (beforeText) {
      parseUntaggedContent(beforeText, work.characterName, segments);
    }
  }

  // Parse each speaker block
  for (let i = 0; i < resolvedMatches.length; i++) {
    const { m, speakerInfo } = resolvedMatches[i]!;
    const blockStart = m.index! + m[0].length;
    const blockEnd = i + 1 < resolvedMatches.length ? resolvedMatches[i + 1]!.m.index! : trimmed.length;
    const blockText = trimmed.slice(blockStart, blockEnd).trim();

    if (blockText) {
      parseSpeakerBlock(blockText, speakerInfo?.name ?? work.characterName, segments);
    }
  }

  return segments;
}

function AssistantResponse({
  work,
  content = "",
  isAnimating = false,
  isLight = false,
  fontSize = "16px",
}: {
  work: Work;
  content?: string;
  isAnimating?: boolean;
  isLight?: boolean;
  fontSize?: string;
}) {
  const segments = parseAssistantSegments(content, work);
  const fs: React.CSSProperties = { fontSize, lineHeight: 1.65 };
  return (
    <div className="space-y-3">
      {segments.map((seg, segIndex) => {
        const key = `seg-${segIndex}`;
        if (seg.type === "narration") {
          return (
            <div
              key={key}
              className={cn(
                "italic leading-relaxed py-0.5",
                isLight ? "text-slate-600 font-normal" : "text-muted-foreground/90"
              )}
              style={fs}
            >
              <MessageResponse isAnimating={isAnimating}>{seg.text}</MessageResponse>
            </div>
          );
        }
        const rawSpeakerInfo = getSpeakerInfo(seg.speaker, work);
        const speakerInfo = rawSpeakerInfo
          ? { ...rawSpeakerInfo, name: rawSpeakerInfo.name ?? work.characterName.trim() }
          : {
              name: work.characterName.trim(),
              avatar: resolveAvatar(work.avatar),
              role: "",
              isMain: true,
            };
        const theme = getSpeakerTheme(
          { name: speakerInfo.name, isMain: speakerInfo.isMain },
          work,
          isLight,
        );
        return (
          <div key={key} className="space-y-1.5 my-1.5">
            <div className="flex items-center gap-1.5 px-0.5">
              {speakerInfo.avatar ? (
                <img
                  src={speakerInfo.avatar}
                  alt={speakerInfo.name}
                  className="size-5 rounded-full object-cover border shadow-2xs"
                  style={{ borderColor: hexToRgba(theme.nameColor, 0.45) }}
                />
              ) : (
                <span
                  className="flex size-5 items-center justify-center rounded-full border text-[11px] font-bold shadow-2xs"
                  style={theme.badgeStyle}
                >
                  {speakerInfo.name.slice(0, 1)}
                </span>
              )}
              {/* 이름: 인라인 color로 CSS 우선순위 보장 */}
              <span
                className="text-xs font-semibold tracking-wide"
                style={{ color: theme.nameColor }}
              >
                {speakerInfo.name}
              </span>
              {/* (주인공) 등 role 텍스트 미표시 */}
            </div>
            {/* 말풍선: 모든 캐릭터 동일 인라인 스타일 */}
            <div
              className="w-fit max-w-[95%] rounded-2xl rounded-tl-sm px-4 py-2.5"
              style={{ ...theme.bubbleStyle, ...fs }}
            >
              <MessageResponse isAnimating={isAnimating}>{seg.text}</MessageResponse>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UserResponse({
  content = "",
  isAnimating = false,
  isLight = false,
  fontSize = "16px",
}: {
  content?: string;
  isAnimating?: boolean;
  isLight?: boolean;
  fontSize?: string;
}) {
  const fs: React.CSSProperties = { fontSize, lineHeight: 1.65 };
  const safeContent = typeof content === "string" ? content : String(content ?? "");
  const lines = safeContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return (
    <div className="space-y-2 w-full flex flex-col items-end">
      {lines.map((line, lineIndex) => {
        const parts = line.split(/(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")/g).filter(Boolean);
        return (
          <div key={lineIndex} className="space-y-1.5 w-full flex flex-col items-end">
            {parts.map((part, partIndex) => {
              const trimmed = part.trim();
              if (!trimmed) return null;
              const isQuoted = /^(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")$/.test(trimmed);
              const key = `${lineIndex}:${partIndex}`;
              if (isQuoted) {
                return (
                  <div
                    key={key}
                    className={cn(
                      "w-fit max-w-[95%] rounded-2xl rounded-br-sm border px-4 py-2.5 shadow-sm ml-auto",
                      isLight
                        ? "border-pink-300 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-medium"
                        : "border-pink-200/50 bg-pink-300/25 text-pink-50"
                    )}
                  style={fs}>
                    <MessageResponse isAnimating={isAnimating}>{trimmed}</MessageResponse>
                  </div>
                );
              }
              const isNarration =
                trimmed.startsWith("*") ||
                (trimmed.startsWith("(") && trimmed.endsWith(")")) ||
                (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
                parts.some((candidate) => /^(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")$/.test(candidate.trim()));
              if (!isNarration) {
                return (
                  <div
                    key={key}
                    className={cn(
                      "w-fit max-w-[95%] rounded-2xl rounded-br-sm border px-4 py-2.5 shadow-sm ml-auto",
                      isLight
                        ? "border-pink-300 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-medium"
                        : "border-pink-200/50 bg-pink-300/25 text-pink-50"
                    )}
                  style={fs}>
                    <MessageResponse isAnimating={isAnimating}>{trimmed}</MessageResponse>
                  </div>
                );
              }
              return (
                <div
                  key={key}
                  className={cn(
                    "w-full text-right leading-relaxed py-0.5",
                    isLight
                      ? "text-slate-700 [&_*]:text-slate-700 [&_p]:inline"
                      : "text-white [&_*]:text-white [&_p]:inline"
                  )}
                  style={fs}
                >
                  <MessageResponse isAnimating={isAnimating}>{trimmed}</MessageResponse>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
