import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Eraser, Eye, EyeOff, Lock, Minus, Pin, Plus, RotateCcw, ShieldAlert, Sparkle, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { checkContentViolation } from "@/constants/bannedWords";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { PageHeader } from "./PageHeader";
import { AvatarPicker, type AvatarMode } from "./AvatarPicker";
import { BannerCropper } from "./BannerCropper";
import { ADMIN_PASSWORD, DEFAULT_AVATAR, isAdminModeEnabled, resolveAvatar, setAdminModeEnabled } from "@/lib/avatars";
import { useAuth } from "@/lib/auth";
import { DEFAULT_BANNER_CROP, normalizeCrop } from "@/lib/banner";
import { actions, newId, type Work } from "@/lib/store";
import { loadSession, supabaseUpsertWork } from "@/lib/supabase";
import { draftKey, EMPTY_DRAFT, readDraft, writeDraft, clearDraft, type Draft } from "@/lib/draft";
import { AGE_RATINGS, ageRatingBadgeClass, ageRatingLabel, fixedAgeRatingPrompt } from "@/lib/age-rating";
import { PersonaImageInput } from "@/components/app/PersonaImageInput";
import { SideCharacterCard } from "@/components/app/SideCharacterCard";
import type { SideCharacterDraft } from "@/lib/draft";
import { BasicImageUpload } from "@/components/app/BasicImageUpload";

function fromWork(w: Work): Draft {
  return {
    title: w.title,
    characterName: w.characterName,
    avatar: w.avatar,
    bannerCrop: normalizeCrop(w.bannerCrop),
    tagline: w.tagline,
    greeting: w.greeting,
    greeting2: w.greeting2 ?? "",
    greeting3: w.greeting3 ?? "",
    greeting4: w.greeting4 ?? "",
    greeting5: w.greeting5 ?? "",
    episodeBody: w.episodeBody ?? "",
    publicInfo: w.publicInfo ?? "",
    sideCharacters: w.sideCharacters ?? "",
    sideCharacterList: (w.sideCharacterList ?? []).map((c) => ({
      name: c.name,
      role: c.role,
      description: c.description,
      image: c.image ?? "",
    })),
    basicImage: w.basicImage ?? "",
    plotLocked: w.plotLocked ?? true,
    systemPrompt: w.systemPrompt,
    ageRating: w.ageRating ?? "15",
    customAgeRatingPrompt: w.customAgeRatingPrompt ?? "",
    isPinned: !!w.isPinned,
    isPrivate: !!w.isPrivate,
    persona1Name: w.creatorPersonas?.[0]?.name ?? "",
    persona1Image: w.creatorPersonas?.[0]?.image ?? "",
    persona1Appearance: w.creatorPersonas?.[0]?.appearance ?? "",
    persona1Personality: w.creatorPersonas?.[0]?.personality ?? "",
    persona2Name: w.creatorPersonas?.[1]?.name ?? "",
    persona2Image: w.creatorPersonas?.[1]?.image ?? "",
    persona2Appearance: w.creatorPersonas?.[1]?.appearance ?? "",
    persona2Personality: w.creatorPersonas?.[1]?.personality ?? "",
    tags: (w.tags ?? []).join(", "),
    imageMode: w.avatar.startsWith("preset:") ? "preset" : "upload",
    appearance: "",
    chapter1: w.chapter1 ?? "",
    chapter1StartsAt: w.chapter1StartsAt ?? "",
    chapter2: w.chapter2 ?? "",
    chapter2StartsAt: w.chapter2StartsAt ?? "",
    chapter3: w.chapter3 ?? "",
    chapter3StartsAt: w.chapter3StartsAt ?? "",
    relationshipSpeed: w.relationshipSpeed ?? "normal",
  };
}

const same = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b);
type TextDraft = Pick<
  Draft,
  | "title" | "characterName" | "tagline" | "greeting" | "greeting2" | "greeting3" | "greeting4" | "greeting5" | "episodeBody" | "publicInfo" | "sideCharacters" | "plotLocked" | "systemPrompt" | "ageRating"
  | "customAgeRatingPrompt" | "isPinned" | "isPrivate"
  | "persona1Name" | "persona1Image" | "persona1Appearance" | "persona1Personality"
  | "persona2Name" | "persona2Image" | "persona2Appearance" | "persona2Personality" | "tags"
  | "sideCharacterList"
  | "chapter1" | "chapter1StartsAt" | "chapter2" | "chapter2StartsAt" | "chapter3" | "chapter3StartsAt"
  | "relationshipSpeed"
>;
type ImageDraft = Pick<Draft, "avatar" | "bannerCrop" | "imageMode" | "appearance" | "basicImage">;

function splitDraft(draft: Draft): [TextDraft, ImageDraft] {
  return [
    {
      title: draft.title,
      characterName: draft.characterName,
      tagline: draft.tagline,
      greeting: draft.greeting,
      greeting2: draft.greeting2,
      greeting3: draft.greeting3,
      greeting4: draft.greeting4,
      greeting5: draft.greeting5,
      episodeBody: draft.episodeBody,
      publicInfo: draft.publicInfo,
      sideCharacters: draft.sideCharacters,
      plotLocked: draft.plotLocked,
      systemPrompt: draft.systemPrompt,
      ageRating: draft.ageRating,
      customAgeRatingPrompt: draft.customAgeRatingPrompt,
      isPinned: draft.isPinned,
      isPrivate: draft.isPrivate,
      persona1Name: draft.persona1Name,
      persona1Image: draft.persona1Image,
      persona1Appearance: draft.persona1Appearance,
      persona1Personality: draft.persona1Personality,
      persona2Name: draft.persona2Name,
      persona2Image: draft.persona2Image,
      persona2Appearance: draft.persona2Appearance,
      persona2Personality: draft.persona2Personality,
      tags: draft.tags,
      sideCharacterList: draft.sideCharacterList,
      chapter1: draft.chapter1,
      chapter1StartsAt: draft.chapter1StartsAt,
      chapter2: draft.chapter2,
      chapter2StartsAt: draft.chapter2StartsAt,
      chapter3: draft.chapter3,
      chapter3StartsAt: draft.chapter3StartsAt,
      relationshipSpeed: draft.relationshipSpeed,
    },
    {
      avatar: draft.avatar,
      bannerCrop: draft.bannerCrop,
      imageMode: draft.imageMode,
      appearance: draft.appearance,
      basicImage: draft.basicImage,
    },
  ];
}

export function WorkForm({
  initial,
  title,
  subtitle,
  headerRight,
}: {
  initial?: Work;
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
}) {
  const navigate = useNavigate();
  const { isAdmin, user, isCreator } = useAuth();
  const isRealCreator = user?.role === "creator";
  
  const adminVerified = isAdmin;

  const original = initial ? fromWork(initial) : EMPTY_DRAFT;
  const key = draftKey(initial?.id);
  const [initialText, initialImage] = splitDraft(original);
  const [textDraft, setTextDraft] = useState<TextDraft>(initialText);
  const [imageDraft, setImageDraft] = useState<ImageDraft>(initialImage);
  const draft = useMemo(() => ({ ...textDraft, ...imageDraft }), [textDraft, imageDraft]);
  const availableAgeRatings = isAdmin ? AGE_RATINGS : AGE_RATINGS.filter((r) => r.value !== "19");
  const effectiveAgeRating = (!isAdmin && draft.ageRating === "19") ? "15" : draft.ageRating;
  const [loaded, setLoaded] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [agreed, setAgreed] = useState(!!initial); // 수정 모드는 이미 동의한 작품
  const [guideOpen, setGuideOpen] = useState(true);
  // 추가 도입부 슬롯 갯수 (1~5; 1은 항상 보임)
  const [greetingSlots, setGreetingSlots] = useState<number>(() => {
    const extras = [initial?.greeting2, initial?.greeting3, initial?.greeting4, initial?.greeting5];
    const filled = extras.filter(Boolean).length;
    return Math.max(1, 1 + filled);
  });
  const latest = useRef(draft);
  const fieldRefs = useRef<Partial<Record<"tagline" | "publicInfo" | "sideCharacters" | "greeting" | "systemPrompt", HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const pendingTokenCaret = useRef<{ field: "tagline" | "publicInfo" | "sideCharacters" | "greeting" | "systemPrompt"; caret: number } | null>(null);
  latest.current = draft;

  useEffect(() => {
    if (!isAdmin && textDraft.ageRating === "19") {
      setTextDraft((prev) => ({ ...prev, ageRating: "15" }));
    }
  }, [isAdmin, textDraft.ageRating]);

  // Restore an autosaved draft after hydration (never in the initial render → no mismatch).
  useEffect(() => {
    const saved = readDraft(key);
    if (saved && !same(saved, original)) {
      const [savedText, savedImage] = splitDraft(saved);
      setTextDraft(savedText);
      setImageDraft(savedImage);
      toast("작성 중이던 내용을 불러왔어요.");
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Autosave while typing, and flush right away when the page is hidden (e.g. the phone opens
  // the photo picker / camera and the browser may discard the tab).
  useEffect(() => {
    if (!loaded) return;
    const save = flushDraft;
    const t = setTimeout(save, 300);
    const onHide = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, loaded, key]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    if (k === "avatar" || k === "bannerCrop" || k === "imageMode" || k === "appearance" || k === "basicImage") {
      setImageDraft((d) => ({ ...d, [k]: v } as ImageDraft));
    } else {
      setTextDraft((d) => ({ ...d, [k]: v } as TextDraft));
    }
  };
  const changed = !same(draft, original);

  function insertUserToken(field: "tagline" | "publicInfo" | "sideCharacters" | "greeting" | "systemPrompt") {
    const element = fieldRefs.current[field];
    const value = draft[field];
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}{{user}}${value.slice(end)}`;
    pendingTokenCaret.current = { field, caret: start + "{{user}}".length };
    set(field, next);
  }

  useLayoutEffect(() => {
    const pending = pendingTokenCaret.current;
    if (!pending) return;
    pendingTokenCaret.current = null;
    const element = fieldRefs.current[pending.field];
    element?.focus();
    element?.setSelectionRange(pending.caret, pending.caret);
  }, [draft]);

  function userTokenHelper(field: "tagline" | "publicInfo" | "sideCharacters" | "greeting" | "systemPrompt") {
    return (
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => insertUserToken(field)}
        className="rounded-full border border-primary/25 bg-accent/50 px-2.5 py-1 font-mono text-[11px] text-accent-foreground transition-colors hover:border-primary/50 hover:bg-accent"
      >
        + {"{{user}}"}
      </button>
    );
  }

  function flushDraft() {
    if (!loaded) return;
    if (same(latest.current, original)) clearDraft(key);
    else writeDraft(key, latest.current);
  }

  const missing = (
    [
      ["title", "작품 제목"],
      ["characterName", "캐릭터 이름"],
      ["tagline", "한 줄 소개"],
      ["greeting", "이야기의 시작(도입부)"],
      ["systemPrompt", "성격/세계관"],
    ] as const
  ).filter(([k]) => !draft[k].trim());

  function onSave() {
    if (missing.length) {
      toast.error(`${missing.map(([, l]) => l).join(", ")}을(를) 입력해 주세요.`);
      return;
    }
    if (!agreed) {
      toast.error("하단의 책임 동의에 체크해 주세요.");
      return;
    }
    // 콘텐츠 위반 검사 (3단계)
    const violation = checkContentViolation(
      [
        draft.title,
        draft.tagline,
        draft.characterName,
        draft.publicInfo,
        draft.sideCharacters,
        draft.greeting,
        draft.episodeBody,
        draft.systemPrompt,
      ],
      effectiveAgeRating,
    );
    if (violation) {
      if (violation.level === "BLOCK") {
        toast.error(
          `등록 불가: ${violation.reason}\n법적으로 허용되지 않는 콘텐츠가 포함되어 있어 저장할 수 없습니다.`,
          { duration: 7000 },
        );
        return;
      }
      if (violation.level === "REVIEW") {
        toast.warning(
          `검토 필요: ${violation.reason}\n이 작품은 관리자 검토 후 게시됩니다.`,
          { duration: 5000 },
        );
        // REVIEW는 저장은 허용하되 PENDING으로 강제 전환
      }
      // WARN은 경고만 (19세 등급이므로 저장 허용)
    }
    const makeCreatorPersona = (name: string, image: string, appearance: string, personality: string) => {
      const persona = {
        name: name.trim(),
        ...(image ? { image } : {}),
        appearance: appearance.trim(),
        personality: personality.trim(),
      };
      return Object.values(persona).some(Boolean) ? persona : null;
    };
    const work: Work = {
      ...(initial ?? {}),
      id: initial?.id ?? newId("work"),
      title: draft.title.trim(),
      characterName: draft.characterName.trim(),
      avatar: draft.avatar || DEFAULT_AVATAR,
      bannerCrop: normalizeCrop(draft.bannerCrop),
      tagline: draft.tagline.trim(),
      greeting: draft.greeting,
      ...(draft.greeting2?.trim() ? { greeting2: draft.greeting2 } : {}),
      ...(draft.greeting3?.trim() ? { greeting3: draft.greeting3 } : {}),
      ...(draft.greeting4?.trim() ? { greeting4: draft.greeting4 } : {}),
      ...(draft.greeting5?.trim() ? { greeting5: draft.greeting5 } : {}),
      episodeBody: draft.episodeBody,
      publicInfo: draft.publicInfo.trim(),
      sideCharacters: draft.sideCharacters.trim(),
      sideCharacterList: draft.sideCharacterList,
      basicImage: draft.basicImage,
      plotLocked: draft.plotLocked,
      isPinned: isAdmin ? draft.isPinned : false,
      isPrivate: isAdmin ? draft.isPrivate : false,
      systemPrompt: draft.systemPrompt.trim(),
      ageRating: effectiveAgeRating,
      customAgeRatingPrompt: adminVerified
        ? (draft.customAgeRatingPrompt.trim() || undefined)
        : (initial?.customAgeRatingPrompt ?? undefined),
      creatorPersonas: [
        makeCreatorPersona(draft.persona1Name, draft.persona1Image, draft.persona1Appearance, draft.persona1Personality),
        makeCreatorPersona(draft.persona2Name, draft.persona2Image, draft.persona2Appearance, draft.persona2Personality),
      ],
      tags: draft.tags
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean)
        .slice(0, 10),
      createdByMe: initial?.createdByMe ?? true,
      ...(initial?.isSample ? { isSample: true } : {}),
      ...(initial?.isOfficial ? { isOfficial: true } : {}),
      createdAt: initial?.createdAt ?? Date.now(),
      // All submissions are immediately APPROVED (instant publish).
      status: "APPROVED" as const,
      ...(draft.chapter1.trim() ? { chapter1: draft.chapter1.trim() } : {}),
      ...(draft.chapter1StartsAt.trim() ? { chapter1StartsAt: draft.chapter1StartsAt.trim() } : {}),
      ...(draft.chapter2.trim() ? { chapter2: draft.chapter2.trim() } : {}),
      ...(draft.chapter2StartsAt.trim() ? { chapter2StartsAt: draft.chapter2StartsAt.trim() } : {}),
      ...(draft.chapter3.trim() ? { chapter3: draft.chapter3.trim() } : {}),
      ...(draft.chapter3StartsAt.trim() ? { chapter3StartsAt: draft.chapter3StartsAt.trim() } : {}),
      relationshipSpeed: draft.relationshipSpeed ?? "normal",
    };
    try {
      actions.saveWork(work);
      // Supabase에도 동기화 (비동기, 실패해도 로컬 저장은 유지)
      const session = loadSession();
      supabaseUpsertWork(work, session?.token ?? "", session?.user?.id ?? "").catch(() => {});
    } catch (e) {
      toast.error((e as Error).message);
      return;
    }
    clearDraft(key);
    setLoaded(false);
    if (initial) {
      toast.success("작품을 수정했어요.");
    } else {
      toast.success("새 작품이 탄생했어요 🌹");
    }
    navigate({ to: initial ? "/my" : "/" });
  }

  /** Save only the basic image immediately (admin edit mode). */
  function saveBasicImage() {
    if (!initial) return;
    try {
      actions.saveWork({ ...initial, basicImage: draft.basicImage.trim() || undefined });
      toast.success("기본 이미지가 저장됐어요.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  function resetDraft() {
    const [resetText, resetImage] = splitDraft(original);
    setTextDraft(resetText);
    setImageDraft(resetImage);
    clearDraft(key);
    setConfirmClear(false);
    toast.success(initial ? "저장된 내용으로 되돌렸어요." : "작성 내용을 비웠어요.");
  }

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        right={
          <div className="flex items-center gap-1.5">
            <span className={`whitespace-nowrap rounded-full border px-2 py-1 text-[10px] font-semibold ${ageRatingBadgeClass(effectiveAgeRating)}`}>
              {ageRatingLabel(effectiveAgeRating, true)}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={!changed}
              onClick={() => setConfirmClear(true)}
              className="text-muted-foreground"
            >
              {initial ? <Undo2 /> : <Eraser />}
              {initial ? "되돌리기" : "작성 내용 비우기"}
            </Button>
            {headerRight}
          </div>
        }
      />
      <div className="space-y-7 px-5 py-6">
        <p className="-mt-2 text-center text-[11px] text-muted-foreground">
          {loaded && changed ? "✓ 작성 중인 내용이 이 기기에 자동 임시저장되고 있어요" : "\u00a0"}
        </p>

        {/* 창작 가이드라인 안내 박스 */}
        <div className="rounded-2xl border border-lavender/30 bg-lavender/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <span className="text-sm font-semibold text-lavender">📋 창작 가이드라인 (등록 전 필독)</span>
            {guideOpen ? <ChevronUp className="size-4 text-lavender" /> : <ChevronDown className="size-4 text-lavender" />}
          </button>
          {guideOpen && (
            <ul className="border-t border-lavender/20 px-4 pb-4 pt-3 text-xs leading-relaxed text-lavender/80 space-y-1.5">
              <li>🚫 실존 인물(연예인·공인·일반인 등)의 이름·초상권·명예를 무단 도용하는 콘텐츠는 금지됩니다.</li>
              <li>🚫 타인의 소설·웹툰 등 저작물을 무단 복제하거나 거의 그대로 사용하는 행위는 금지됩니다.</li>
              <li>🚫 본 서비스는 <strong className="text-lavender">만 19세 이상 이용가</strong> 기준으로 운영되며, 성인 콘텐츠는 허용되나 아동·청소년이 등장하는 성적 묘사는 절대 금지됩니다.</li>
              <li>🚫 모든 등장인물은 성인(20세 이상)으로 설정해야 하며, 연령 기준을 벗어나는 부적절한 로맨스 연출은 절대 금지됩니다.</li>
              <li>🚫 상대방이 거부·거절 의사를 표한 상황에서의 강제적이거나 일방적인 신체 접촉 묘사 및 미화는 금지됩니다.</li>
              <li>⚠️ 위 금지 항목은 모든 작품에 예외 없이 적용됩니다.</li>
              <li>⚠️ 위 사항 위반 시 사전 통보 없이 게시 중단 및 삭제 처리될 수 있습니다.</li>
            </ul>
          )}
        </div>

        <Field label="작품 제목" hint="예) 달빛 아래의 계약">
          <Input
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            maxLength={40}
            placeholder="이 이야기의 제목"
          />
        </Field>
        <Field label="캐릭터 이름">
          <Input
            value={draft.characterName}
            onChange={(e) => set("characterName", e.target.value)}
            maxLength={20}
            placeholder="당신과 사랑에 빠질 사람"
          />
        </Field>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">이미지</Label>
          </div>
          <AvatarPicker
            value={draft.avatar}
            onChange={(v) =>
              setImageDraft((d) =>
                d.avatar === v ? d : { ...d, avatar: v, bannerCrop: DEFAULT_BANNER_CROP },
              )
            }
            mode={draft.imageMode}
            onModeChange={(m: AvatarMode) => set("imageMode", m)}
            appearance={draft.appearance}
            onAppearanceChange={(v) => set("appearance", v)}
            onBeforeImageChange={flushDraft}
          />
          {resolveAvatar(draft.avatar) && (
            <BannerCropper
              src={resolveAvatar(draft.avatar)!}
              value={draft.bannerCrop}
              onChange={(c) => set("bannerCrop", c)}
            />
          )}
        </div>
        <Field label="한 줄 소개" hint={<div className="flex items-center gap-2">{userTokenHelper("tagline")}<span>{draft.tagline.length}/110</span></div>}>
          <Textarea
            ref={(element) => { fieldRefs.current.tagline = element; }}
            value={draft.tagline}
            onChange={(e) => set("tagline", e.target.value)}
            rows={3}
            maxLength={110}
            placeholder="카드에 보이는 짧은 설명 (대사와 지문을 엔터로 구분해 작성하세요)"
          />
        </Field>
        <Field label="태그" hint="쉼표로 구분, 최대 10개">
          <Input
            value={draft.tags}
            onChange={(e) => set("tags", e.target.value)}
            placeholder="현대, 로맨스, 다정남"
          />
        </Field>
        <Field label="사용자에게 보이는 캐릭터 정보" hint={<div className="flex items-center gap-2"><span>작품 소개 화면에 표시</span>{userTokenHelper("publicInfo")}</div>}>
          <Textarea
            ref={(element) => { fieldRefs.current.publicInfo = element; }}
            value={draft.publicInfo}
            onChange={(e) => set("publicInfo", e.target.value)}
            rows={6}
            placeholder={
              "나이 · 직업\n\n외모와 성격, 둘의 관계를 독자에게 소개해 주세요.\n\n💬 말투: …"
            }
          />
        </Field>
        <section className="space-y-4 rounded-2xl border border-primary/20 bg-card/60 p-4">
          <div>
            <h2 className="font-display text-lg font-bold">유저 페르소나</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              독자가 선택해 대화에 적용할 수 있는 유저 페르소나 설정이에요. 원치 않는 항목은 비워 두셔도 좋습니다.
            </p>
          </div>
          {/* 페르소나 1 */}
          <fieldset className="space-y-3 rounded-xl border border-[#C98D96]/70 p-3">
            <legend className="px-1 text-sm font-semibold">기본 유저 페르소나 1</legend>
            <PersonaImageInput value={draft.persona1Image} onChange={(image) => set("persona1Image", image)} />
            <Field label="이름" hint="선택 입력">
              <Input value={draft.persona1Name} onChange={(e) => set("persona1Name", e.target.value)} maxLength={30} placeholder="예) 서린" />
            </Field>
            <Field label="외모 및 분위기" hint="선택 입력">
              <Textarea value={draft.persona1Appearance} onChange={(e) => set("persona1Appearance", e.target.value)} rows={2} maxLength={600} placeholder="예) 검은 머리와 고요한 눈빛, 오래된 책 향기를 닮은 분위기" />
            </Field>
            <Field label="성격 · 배경 설정" hint={<span className="font-semibold text-blue-500">나이, 성별, 직업, 주인공과의 관계 필수 표기</span>}>
              <Textarea value={draft.persona1Personality} onChange={(e) => set("persona1Personality", e.target.value)} rows={5} maxLength={1200} placeholder={`[필수 표기 항목]\n- 나이:\n- 성별:\n- 직업:\n- 주인공과의 관계:\n\n예) 24세, 여성, 플로리스트, 주인공 ${draft.characterName || "상대"}의 오랜 소꿉친구이자 첫사랑.`} />
            </Field>
          </fieldset>
          {/* 페르소나 2 — +추가 버튼으로 토글 */}
          {draft.persona2Name || draft.persona2Appearance || draft.persona2Personality || draft.persona2Image ? (
            <fieldset className="space-y-3 rounded-xl border border-[#C98D96]/70 p-3">
              <div className="flex items-center justify-between">
                <legend className="px-1 text-sm font-semibold">기본 유저 페르소나 2</legend>
                <button type="button" onClick={() => { set("persona2Name", ""); set("persona2Image", ""); set("persona2Appearance", ""); set("persona2Personality", ""); }} className="text-xs text-muted-foreground hover:text-destructive">삭제</button>
              </div>
              <PersonaImageInput value={draft.persona2Image} onChange={(image) => set("persona2Image", image)} />
              <Field label="이름" hint="선택 입력">
                <Input value={draft.persona2Name} onChange={(e) => set("persona2Name", e.target.value)} maxLength={30} placeholder="예) 하린" />
              </Field>
              <Field label="외모 및 분위기" hint="선택 입력">
                <Textarea value={draft.persona2Appearance} onChange={(e) => set("persona2Appearance", e.target.value)} rows={2} maxLength={600} placeholder="예) 짧은 갈색 머리, 활달하고 밝은 분위기" />
              </Field>
              <Field label="성격 · 배경 설정" hint={<span className="font-semibold text-blue-500">나이, 성별, 직업, 주인공과의 관계 필수 표기</span>}>
                <Textarea value={draft.persona2Personality} onChange={(e) => set("persona2Personality", e.target.value)} rows={5} maxLength={1200} placeholder={`[필수 표기 항목]\n- 나이:\n- 성별:\n- 직업:\n- 주인공과의 관계:`} />
              </Field>
            </fieldset>
          ) : (
            <button
              type="button"
              onClick={() => set("persona2Name", " ")}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C98D96]/60 py-3 text-sm text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
            >
              + 페르소나 추가
            </button>
          )}
        </section>
        <section className="space-y-4 rounded-2xl border border-lavender/20 bg-card/60 p-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">등장인물 추가</h3>
          <div className="grid grid-cols-1 gap-4">
            {draft.sideCharacterList.map((char, idx) => (
              <SideCharacterCard
                key={idx}
                value={char}
                index={idx + 1}
                onChange={(next: SideCharacterDraft) => {
                  const newList = [...draft.sideCharacterList];
                  newList[idx] = { ...next, image: next.image ?? "" };
                  set("sideCharacterList", newList);
                }}
                onRemove={() => {
                  const newList = [...draft.sideCharacterList];
                  newList.splice(idx, 1);
                  set("sideCharacterList", newList);
                }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 mt-4">
            <Button
              variant="ghost"
              size="sm"
              disabled={draft.sideCharacterList.length > 0 && draft.sideCharacterList[draft.sideCharacterList.length - 1]!.name === ""}
              onClick={() => {
                const newList = [...draft.sideCharacterList];
                newList.push({
                  name: "",
                  role: "",
                  description: "",
                  image: "",
                });
                set("sideCharacterList", newList);
              }}
              className="text-xs text-muted-foreground hover:text-destructive"
            >
              + 등장인물 추가
            </Button>
          </div>
        </section>
        <Field label="이야기의 시작 (도입부)" hint={<div className="flex items-center gap-2"><span>*별표*로 행동 묘사</span>{userTokenHelper("greeting")}</div>}>
          <Textarea
            ref={(element) => { fieldRefs.current.greeting = element; }}
            value={draft.greeting}
            onChange={(e) => set("greeting", e.target.value)}
            rows={12}
            className="min-h-64"
            placeholder={
              "*비 내리는 밤, 그가 천천히 고개를 들어 당신을 바라본다.*\n\n…왔구나. 기다렸어.\n\n대화가 시작되는 장면을 길게 써 주세요. 채팅방의 첫 메시지가 돼요."
            }
          />
        </Field>
        {/* 도입부 추가 슬롯 (최대 5개) */}
        {greetingSlots > 1 && ([2, 3, 4, 5] as const).slice(0, greetingSlots - 1).map((n) => {
          const key = `greeting${n}` as "greeting2" | "greeting3" | "greeting4" | "greeting5";
          return (
            <div key={n} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">도입부 {n}</span>
                {n === greetingSlots && (
                  <button
                    type="button"
                    onClick={() => {
                      set(key, "");
                      setGreetingSlots((s) => s - 1);
                    }}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Minus className="size-3" /> 삭제
                  </button>
                )}
              </div>
              <Textarea
                value={draft[key]}
                onChange={(e) => set(key, e.target.value)}
                rows={10}
                className="min-h-48"
                placeholder={`도입부 ${n} — 채팅방 시작 시 선택 가능한 다른 버전의 첫 장면`}
              />
            </div>
          );
        })}
        {greetingSlots < 5 && (
          <button
            type="button"
            onClick={() => setGreetingSlots((s) => s + 1)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 py-3 text-sm text-muted-foreground hover:border-primary/70 hover:text-foreground transition-colors"
          >
            <Plus className="size-4" /> 도입부 추가 ({greetingSlots}/5)
          </button>
        )}
        {/* 챕터 1~3: 도입부 이후 단계별 전개 */}
        <section className="space-y-4 rounded-2xl border border-[#C98D96] bg-card/60 p-4">
          <div>
            <h2 className="text-sm font-semibold">📖 챕터 (도입부 이후 전개, 최대 3개)</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              도입부가 끝난 뒤 이야기가 어떻게 진행될지 단계별로 작성해 주세요.
              각 챕터의 <span className="font-semibold text-foreground">시작 시점</span>을 명시하면 AI가 그 시점 이전에는 해당 내용을 먼저 꺼내지 않습니다.
            </p>
          </div>
          {([1, 2, 3] as const).map((n) => {
            const bodyKey = `chapter${n}` as const;
            const timeKey = `chapter${n}StartsAt` as const;
            const bodyValue: string = (draft as any)[bodyKey] ?? "";
            return (
              <div key={n} className="space-y-2 border-t border-[#C98D96]/50 pt-3 first:border-0 first:pt-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground">챕터 {n}</p>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const el = document.getElementById(`chapter-body-${n}`) as HTMLTextAreaElement | null;
                      const start = el?.selectionStart ?? bodyValue.length;
                      const end = el?.selectionEnd ?? bodyValue.length;
                      const next = `${bodyValue.slice(0, start)}{{user}}${bodyValue.slice(end)}`;
                      set(bodyKey as any, next);
                      setTimeout(() => {
                        el?.focus();
                        el?.setSelectionRange(start + 8, start + 8);
                      }, 0);
                    }}
                    className="rounded-full border border-primary/25 bg-accent/50 px-2.5 py-1 font-mono text-[11px] text-accent-foreground transition-colors hover:border-primary/50 hover:bg-accent"
                  >
                    + {"{{user}}"}
                  </button>
                </div>
                <input
                  type="text"
                  value={(draft as any)[timeKey]}
                  onChange={(e) => set(timeKey as any, e.target.value)}
                  placeholder={`시작 시점 (예: 도입부 직후 / 3일 뒤 아침 / 함께 여행을 떠난 날)`}
                  className="w-full rounded-lg border border-[#C98D96] bg-background px-3 py-2 text-xs placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <Textarea
                  id={`chapter-body-${n}`}
                  value={bodyValue}
                  onChange={(e) => set(bodyKey as any, e.target.value)}
                  rows={5}
                  placeholder={`챕터 ${n}에서 일어나는 사건, 감정 변화, 반전 등을 적어 주세요.\nAI는 위에서 지정한 시작 시점 이전에 이 내용을 먼저 꺼내지 않습니다.`}
                />
              </div>
            );
          })}
        </section>
        <Field label="상세 성격 · 세계관 (시스템 프롬프트)" hint={<div className="flex items-center gap-2"><span>AI만 보는 설정</span>{userTokenHelper("systemPrompt")}</div>}>
          <Textarea
            ref={(element) => { fieldRefs.current.systemPrompt = element; }}
            value={draft.systemPrompt}
            onChange={(e) => set("systemPrompt", e.target.value)}
            rows={10}
            placeholder={"[외모] …\n[성격] …\n[세계관] …\n[사용자와의 관계] …\n[말투 규칙] …"}
          />
        </Field>
        <section className="space-y-3 rounded-2xl border border-[#C98D96] bg-card/60 p-4">
          <div>
            <h2 className="text-sm font-semibold">이용가 등급 선택</h2>
            <p className="mt-1 text-xs text-muted-foreground">작품의 분위기와 표현에 맞는 등급을 골라 주세요.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {availableAgeRatings.map((rating) => {
              const selected = effectiveAgeRating === rating.value;
              return (
                <button
                  key={rating.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => set("ageRating", rating.value)}
                  className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition-colors ${selected ? ageRatingBadgeClass(rating.value) : "border-[#C98D96] bg-background text-muted-foreground hover:bg-accent"}`}
                >
                  {rating.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 관계 발전 속도 선택 */}
        <section className="space-y-3 rounded-2xl border border-[#C98D96] bg-card/60 p-4">
          <div>
            <h2 className="text-sm font-semibold">관계 발전 속도</h2>
            <p className="mt-1 text-xs text-muted-foreground">캐릭터가 호감을 느끼고 마음을 여는 속도를 설정해 주세요.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["slow", "normal", "fast"] as const).map((speed) => {
              const selected = (draft.relationshipSpeed ?? "normal") === speed;
              const label = { slow: "느림", normal: "보통", fast: "빠름" }[speed];
              return (
                <button
                  key={speed}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => set("relationshipSpeed", speed)}
                  className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition-colors ${selected ? "border-rose-glow bg-rose-glow/20 text-rose-glow" : "border-[#C98D96] bg-background text-muted-foreground hover:bg-accent"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {adminVerified && (
          <section className="space-y-3 rounded-2xl border border-lavender/20 bg-card/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold">
                    이용가 등급 고정 멘트 (관리자 전용 수정)
                  </h2>
                  <span className="rounded-full bg-rose-glow/20 px-2 py-0.5 text-[10px] font-semibold text-rose-glow border border-rose-glow/40">
                    관리자 전용 (수정 가능)
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  관리자(Admin) 전용 기능입니다. 선택한 {ageRatingLabel(effectiveAgeRating)}의 AI 고정 멘트를 직접 수정할 수 있습니다.
                </p>
              </div>
              {draft.customAgeRatingPrompt && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => set("customAgeRatingPrompt", "")}
                  className="h-7 text-xs text-muted-foreground hover:text-foreground shrink-0"
                >
                  <RotateCcw className="size-3 mr-1" />
                  기본 멘트 복원
                </Button>
              )}
            </div>
            <Textarea
              aria-label="관리자 전용 이용가 고정 멘트 수정"
              value={
                draft.customAgeRatingPrompt ||
                fixedAgeRatingPrompt(effectiveAgeRating, draft.characterName.trim() || "{{char}}")
              }
              onChange={(e) => set("customAgeRatingPrompt", e.target.value)}
              rows={4}
              className="text-xs leading-relaxed border-rose-glow/40 focus-visible:ring-blue-600"
              placeholder="관리자 전용: 이용가 등급 고정 멘트를 입력하세요."
            />
          </section>
        )}

        {isAdmin && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-lavender/20 bg-card/60 p-4">
              <div>
                <Label htmlFor="work-pinned" className="text-sm font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Pin className="size-3.5 text-rose-glow" />
                  <span>탐색하기 상단 고정</span>
                </Label>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  탐색하기 목록의 가장 위에 우선 노출합니다.
                </p>
              </div>
              <Switch
                id="work-pinned"
                checked={draft.isPinned}
                onCheckedChange={(checked) => set("isPinned", checked)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-lavender/20 bg-card/60 p-4">
              <div>
                <Label htmlFor="work-private" className="text-sm font-semibold flex items-center gap-1.5 cursor-pointer">
                  <EyeOff className="size-3.5 text-zinc-400" />
                  <span>비공개 설정</span>
                </Label>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  비공개 시 나(관리자/창작자)에게만 보이고 독자에게 숨겨집니다.
                </p>
              </div>
              <Switch
                id="work-private"
                checked={draft.isPrivate}
                onCheckedChange={(checked) => set("isPrivate", checked)}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-lavender/20 bg-card/60 p-4">
          <div>
            <Label htmlFor="plot-lock" className="text-sm font-semibold">플롯 고정</Label>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">설정 잠금 토글 스위치로 AI가 확정 설정을 임의로 바꾸지 못하게 합니다.</p>
          </div>
          <Switch id="plot-lock" checked={draft.plotLocked} onCheckedChange={(checked) => set("plotLocked", checked)} />
        </div>

        {/* 책임 동의 체크박스 */}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C98D96]/60 bg-card/50 px-4 py-3">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-blue-600"
          />
          <span className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">[필수]</span> 본 작품은 타인의 저작권·초상권을 침해하지 않으며, 불법·유해 콘텐츠가 포함될 경우 모든 법적 책임은 작성자 본인에게 있고 사전 통보 없이 삭제될 수 있음에 동의합니다.
          </span>
        </label>

        <Button variant="rose" size="xl" className="w-full" onClick={onSave} disabled={!agreed}>
          <Sparkle /> {initial ? "수정 내용 저장" : "작품 저장하기"}
        </Button>
      </div>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {initial ? "저장된 내용으로 되돌릴까요?" : "작성 내용을 모두 비울까요?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {initial
                ? "수정하던 내용이 사라지고 마지막으로 저장한 작품 내용으로 돌아가요."
                : "지금까지 입력한 내용과 이미지가 모두 지워지며 되돌릴 수 없어요."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={resetDraft}
            >
              {initial ? "되돌리기" : "비우기"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label className="text-sm">{label}</Label>
        {hint && <span className="shrink-0 text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
