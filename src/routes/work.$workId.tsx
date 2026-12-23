import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Eye, EyeOff, Heart, MessageCircleHeart, Pencil, Pin, StickyNote, Trash2 } from "lucide-react";
import { useAppState, chatsForWork, actions } from "@/lib/store";
import { resolveAvatar } from "@/lib/avatars";
import { useAuth } from "@/lib/auth";
import { BANNER_HEIGHT } from "@/lib/banner";
import { AgeRatingBadge } from "@/components/app/AgeRatingBadge";
import { Button } from "@/components/ui/button";
import { MessageResponse } from "@/components/ai-elements/message";
import { APP_NAME } from "@/lib/app-info";
import { toast } from "sonner";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/work/$workId")({
  head: ({ params }) => ({
    meta: [
      { title: `작품 · ${APP_NAME}` },
      { name: "description", content: "로맨스 AI 캐릭터와 대화하세요." },
      { property: "og:type", content: "article" },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: WorkDetailPage,
});

function WorkDetailPage() {
  const { workId } = Route.useParams();
  const { works, chats, hydrated } = useAppState();
  const { isAdmin, user, isAdultVerified } = useAuth();
  const navigate = useNavigate();
  const [memoOpen, setMemoOpen] = useState(false);
  const [memoDraft, setMemoDraft] = useState("");
  const [selectedGreeting, setSelectedGreeting] = useState(1);

  const work = works.find((w) => w.id === workId);
  const isAdult = (work?.ageRating ?? "15") === "19";
  const canView = !isAdult || isAdmin || isAdultVerified;
  const safeWork = work && canView ? work : null;
  const hasChat = safeWork ? chatsForWork(chats, safeWork.id).length > 0 : false;
  const src = safeWork ? resolveAvatar(safeWork.avatar) : undefined;
  const greetings = safeWork ? [
    safeWork.greeting,
    safeWork.greeting2,
    safeWork.greeting3,
    safeWork.greeting4,
    safeWork.greeting5,
  ].filter(Boolean) as string[] : [];

  if (!hydrated) {
    return (
      <main className="pb-24 px-5 pt-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-32 rounded bg-muted" />
          <div className="h-64 rounded-2xl bg-muted" />
          <div className="h-4 w-48 rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
        </div>
      </main>
    );
  }

  if (!safeWork) {
    return (
      <main className="pb-24 flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="font-display text-lg font-bold text-rose-glow">작품을 찾을 수 없어요</p>
        <p className="text-sm text-muted-foreground">삭제되었거나 비공개 작품이에요.</p>
        <Button asChild variant="default">
          <Link to="/">탐색하기로 돌아가기</Link>
        </Button>
      </main>
    );
  }

  return (
    <>
    <main className="pb-28">
      {/* 뒤로 가기 */}
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-background/80 backdrop-blur-md px-4 py-3 border-b border-border/40">
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ChevronLeft className="size-4" /> 탐색하기
          </Link>
        </Button>
        <AgeRatingBadge ageRating={safeWork.ageRating} />
        {isAdmin && (
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => { setMemoDraft(safeWork.adminMemo ?? ""); setMemoOpen(true); }}
              className="flex items-center rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-amber-500/25 transition-colors">
              <StickyNote className="size-3 mr-0.5" />{safeWork.adminMemo ? "✓" : ""}
            </button>
            <button type="button" onClick={() => { actions.toggleWorkPin(safeWork.id); toast.success(safeWork.isPinned ? "고정 해제" : "고정됨 📌"); }}
              className="flex items-center rounded-full bg-rose-glow/15 text-rose-glow border border-rose-glow/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-rose-glow/25 transition-colors">
              <Pin className="size-3" />
            </button>
            <button type="button" onClick={() => { actions.toggleWorkVisibility(safeWork.id); toast.success(safeWork.isPrivate ? "공개 전환" : "비공개 전환"); }}
              className="flex items-center rounded-full bg-zinc-700/50 text-zinc-300 border border-zinc-600 px-2 py-0.5 text-[10px] font-semibold hover:bg-zinc-700 transition-colors">
              {safeWork.isPrivate ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
            </button>
            <button type="button" onClick={() => navigate({ to: "/edit/$workId", params: { workId: safeWork.id } })}
              className="flex items-center rounded-full bg-rose-glow/15 text-rose-glow border border-rose-glow/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-rose-glow/25 transition-colors">
              <Pencil className="size-3" />
            </button>
            <button type="button" onClick={() => { if (confirm("삭제할까요?")) { actions.deleteWork(safeWork.id); navigate({ to: "/" }); } }}
              className="flex items-center rounded-full bg-destructive/15 text-destructive border border-destructive/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-destructive/25 transition-colors">
              <Trash2 className="size-3" />
            </button>
          </div>
        )}
      </div>

      {/* 배너 이미지 */}
      <div
        style={{ height: BANNER_HEIGHT }}
        className="relative mx-4 mt-4 overflow-hidden rounded-2xl"
      >
        {src ? (
          <img
            src={src}
            alt={safeWork.characterName}
            className="size-full bg-card object-contain"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src =
                "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=";
            }}
          />
        ) : (
          <div className="size-full bg-gradient-rose" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-popover/80 to-transparent" />
        {safeWork.tags && safeWork.tags.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 p-3">
            {safeWork.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-accent/80 px-2.5 py-0.5 text-[11px] text-accent-foreground backdrop-blur"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 제목 / 캐릭터명 */}
      <div className="px-5 pt-4">
        <h1 className="font-display text-xl font-bold leading-snug text-foreground">
          {safeWork.title}
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-accent-foreground">
          <Heart className="size-3.5 fill-current" /> {safeWork.characterName}
        </p>
      </div>

      <div className="space-y-5 px-5 pb-4 pt-3">
        {/* 소개글 */}
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
          {safeWork.tagline}
        </p>

        {/* 캐릭터 정보 */}
        {safeWork.publicInfo?.trim() && (
          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              캐릭터 정보
            </h2>
            <p className="whitespace-pre-line rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed text-card-foreground/90">
              {safeWork.publicInfo}
            </p>
          </section>
        )}

        {/* 이야기의 시작 (도입부) */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              이야기의 시작
            </h2>
            {greetings.length > 1 && (
              <div className="flex items-center gap-1">
                {greetings.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedGreeting(i + 1)}
                    className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                      selectedGreeting === i + 1
                        ? "bg-rose-glow text-white"
                        : "bg-card border border-border text-muted-foreground hover:border-rose-glow/50"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed text-card-foreground/90 [&_em]:text-muted-foreground">
            <MessageResponse>{greetings[selectedGreeting - 1] ?? safeWork.greeting}</MessageResponse>
          </div>
        </section>

        {/* 등장인물 */}
        {safeWork.sideCharacterList && safeWork.sideCharacterList.length > 0 && (
          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              등장인물
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {safeWork.sideCharacterList.map((char, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-2xl border border-border bg-card p-3"
                >
                  {char.image && (
                    <img
                      src={char.image}
                      alt={char.name}
                      className="w-full rounded-xl border border-lavender/20"
                    />
                  )}
                  <div>
                    <h3 className="text-sm font-semibold">{char.name}</h3>
                    {char.role && (
                      <p className="text-xs text-muted-foreground">{char.role}</p>
                    )}
                  </div>
                  {char.description && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-card-foreground/90">
                      {char.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 대화 시작 버튼 */}
        <Button
          variant="default"
          className="w-full gap-2 font-semibold"
          onClick={() =>
            navigate({ to: "/chat/$workId", params: { workId: safeWork.id }, search: { choosePersona: true, greetingIndex: selectedGreeting } })
          }
        >
          <MessageCircleHeart className="size-4" />
          {hasChat ? "이어서 대화하기" : "대화 시작하기"}
        </Button>
      </div>
    </main>

    {/* 관리자 메모 다이얼로그 */}
    {isAdmin && (
      <Dialog open={memoOpen} onOpenChange={setMemoOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <DialogHeader><DialogTitle>관리자 메모</DialogTitle></DialogHeader>
          <Textarea value={memoDraft} onChange={(e) => setMemoDraft(e.target.value)} rows={4} className="resize-none" placeholder="메모 입력..." />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setMemoOpen(false)}>취소</Button>
            <Button onClick={() => { actions.saveWork({ ...safeWork, adminMemo: memoDraft }); setMemoOpen(false); toast.success("메모 저장됨"); }}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )}
  </>
  );
}
