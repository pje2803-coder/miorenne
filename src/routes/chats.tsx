import { useState, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { formatDistanceToNowStrict, isToday, format } from "date-fns";
import { ko } from "date-fns/locale";
import { MessageCircleHeart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { actions, useAppState, type Chat, type Work } from "@/lib/store";
import { isAdminModeEnabled } from "@/lib/avatars";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/app/PageHeader";
import { CharacterAvatar } from "@/components/app/CharacterAvatar";
import { AgeRatingBadge } from "@/components/app/AgeRatingBadge";
import { Button } from "@/components/ui/button";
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

export const Route = createFileRoute("/chats")({
  head: () => ({
    meta: [
      { title: "채팅하기 · Blue Rose" },
      {
        name: "description",
        content: "그동안 나눈 대화를 이어가세요. 그 사람은 아직 당신을 기다리고 있어요.",
      },
      { property: "og:title", content: "채팅하기 · Blue Rose" },
      { property: "og:description", content: "그동안 나눈 대화를 이어가세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatsPage,
});

function stripMarkdown(s: string | null | undefined) {
  return String(s ?? "")
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function timeLabel(ts: number) {
  const d = new Date(ts);
  if (Date.now() - ts < 60_000) return "방금";
  if (isToday(d)) return formatDistanceToNowStrict(d, { addSuffix: true, locale: ko });
  return format(d, "M월 d일", { locale: ko });
}

function ChatsPage() {
  const { works = [], chats = {}, hydrated = false } = useAppState();
  const { isAdmin, user, isCreator, isAdultVerified } = useAuth();
  const isRealCreator = user?.role === "creator";
  
  const [chatToDelete, setChatToDelete] = useState<{ chat: Chat; work: Work } | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const isLongPress = useRef(false);

  const rows = Object.values(chats ?? {})
    .filter((c) => Array.isArray(c?.messages) && c.messages.length > 0)
    .map((c) => ({ chat: c, work: (works ?? []).find((w) => w.id === c.workId) }))
    .filter((r): r is { chat: typeof r.chat; work: NonNullable<typeof r.work> } => !!r.work && (isAdmin || isAdultVerified || (r.work.ageRating ?? "15") !== "19"))
    .sort((a, b) => (b.chat.updatedAt ?? 0) - (a.chat.updatedAt ?? 0));

  function confirmDeleteChat() {
    if (!chatToDelete) return;
    try {
      actions.deleteChat(chatToDelete.chat.id);
      toast.success("대화방을 삭제했어요.");
    } catch {
      toast.error("대화방을 삭제하지 못했어요.");
    } finally {
      setChatToDelete(null);
    }
  }

  const isTouchDevice = useRef(false);

  function handleTouchStart(chat: Chat, work: Work) {
    isTouchDevice.current = true;
    isLongPress.current = false;
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
    longPressTimer.current = window.setTimeout(() => {
      isLongPress.current = true;
      setChatToDelete({ chat, work });
    }, 600);
  }

  function handleMouseDown(chat: Chat, work: Work) {
    if (isTouchDevice.current) return;
    isLongPress.current = false;
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
    longPressTimer.current = window.setTimeout(() => {
      isLongPress.current = true;
      setChatToDelete({ chat, work });
    }, 600);
  }

  function handleTouchEnd() {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  return (
    <main className="pb-28">
      <PageHeader title="채팅하기" subtitle="그 사람은 아직 당신을 기다리고 있어요" />
      {hydrated && rows.length === 0 ? (
        <div className="flex flex-col items-center px-8 pt-24 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MessageCircleHeart className="size-7" />
          </div>
          <p className="mt-5 font-display text-lg">아직 나눈 대화가 없어요</p>
          <p className="mt-1 text-sm text-muted-foreground">
            마음에 드는 캐릭터를 찾아 첫마디를 건네보세요.
          </p>
          <Button asChild variant="rose" className="mt-6">
            <Link to="/">캐릭터 둘러보기</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map(({ chat, work }) => {
            const safeMessages = Array.isArray(chat.messages) ? chat.messages : [];
            const last = safeMessages[safeMessages.length - 1] ?? null;
            return (
              <li
                key={chat.id}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setChatToDelete({ chat, work });
                }}
                onTouchStart={() => handleTouchStart(chat, work)}
                onTouchEnd={handleTouchEnd}
                onTouchMove={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                onMouseDown={() => handleMouseDown(chat, work)}
                onMouseUp={handleTouchEnd}
                onMouseLeave={handleTouchEnd}
              >
                <Link
                  to="/chat/$workId"
                  params={{ workId: work.id }}
                  search={{ session: chat.id }}
                  onClick={(e) => {
                    if (isLongPress.current) {
                      e.preventDefault();
                      isLongPress.current = false;
                    }
                  }}
                  className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-card active:bg-card select-none"
                >
                  <CharacterAvatar
                    avatar={work.avatar}
                    name={work.characterName}
                    className="size-14"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate font-semibold">{work.characterName}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {timeLabel(chat.updatedAt)}
                      </span>
                    </div>
                      <div className="flex min-w-0 items-center gap-1.5">
                        <p className="truncate text-xs text-accent-foreground/80">{work.title}</p>
                        <AgeRatingBadge ageRating={work.ageRating} short className="px-1.5 py-0 text-[9px]" />
                      </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {last?.role === "user" && <span className="text-foreground/70">나: </span>}
                      {stripMarkdown(last?.content)}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={!!chatToDelete} onOpenChange={(open) => !open && setChatToDelete(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>대화방을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              ‘{chatToDelete?.work.characterName}’ 캐릭터와의 대화 기록이 삭제되며 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDeleteChat}
            >
              <Trash2 className="size-4 mr-1" /> 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
