import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Flag, Heart, MessageCircleHeart, Pencil, Pin, StickyNote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MessageResponse } from "@/components/ai-elements/message";
import { AgeRatingBadge } from "@/components/app/AgeRatingBadge";
import { Switch } from "@/components/ui/switch";
import { resolveAvatar } from "@/lib/avatars";
import { BANNER_HEIGHT } from "@/lib/banner";
import { actions, type Work } from "@/lib/store";
import { isAdminModeEnabled } from "@/lib/avatars";
import { getCurrentUser, useAuth } from "@/lib/auth";
import { WorkReportModal } from "@/components/app/WorkReportModal";
import { WorkComments } from "@/components/app/WorkComments";

export function WorkDetailDrawer({
  work,
  hasChat,
  infoOnly = false,
  onOpenChange,
}: {
  work: Work | null;
  hasChat: boolean;
  infoOnly?: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { isAdmin: _isAdmin, user, isCreator, isAdultVerified } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [memoOpen, setMemoOpen] = useState(false);
  const [memoDraft, setMemoDraft] = useState("");
  const [userMemoOpen, setUserMemoOpen] = useState(false);
  const [userMemoDraft, setUserMemoDraft] = useState("");
  const src = work ? resolveAvatar(work.avatar) : undefined;
  const isRealCreator = user?.role === "creator";
  // isAdminModeEnabled()는 렌더 중 localStorage를 읽어 SSR 불일치를 일으키므로
  // user가 채워진 뒤 role로 판단 + 초기에도 localStorage를 직접 체크
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const check = () => setIsAdmin(isAdminModeEnabled() && (getCurrentUser()?.role === "creator"));
    check();
    window.addEventListener("miorenne:auth-change", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("miorenne:auth-change", check);
      window.removeEventListener("storage", check);
    };
  }, []);
  
  const isAdult = (work?.ageRating ?? "15") === "19";
  // Drawer는 항상 열리게 하고, 19세 차단은 내부에서만 처리
  const safeWork = work ?? null;
  const isBlocked = isAdult && !isAdmin && !isAdultVerified;
  const canManageWork = Boolean(safeWork && isAdmin);

  return (
    <Drawer open={!!safeWork} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-h-[92dvh] max-w-md border-border bg-popover">
        {safeWork && isBlocked ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="text-4xl">🔞</span>
            <p className="text-sm text-muted-foreground">성인 인증 후 볼 수 있어요.</p>
          </div>
        ) : safeWork && (
          <div className="flex min-h-0 flex-col overflow-y-auto no-scrollbar">
            {/* Top header area: Age rating & management buttons above image */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <div className="flex items-center gap-1.5">
                <AgeRatingBadge ageRating={safeWork.ageRating ?? "15"} />
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => { setMemoDraft(safeWork.adminMemo ?? ""); setMemoOpen(true); }}
                    className="flex items-center gap-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-amber-500/25 transition-colors"
                  >
                    📝{safeWork.adminMemo ? " ✓" : ""}
                  </button>
                )}
                {isAdmin && safeWork.isPinned && (
                  <span className="flex items-center gap-0.5 rounded-full bg-rose-glow/20 text-rose-glow border border-rose-glow/40 px-2 py-0.5 text-[10px] font-semibold">
                    <Pin className="size-2.5 fill-current" />
                  </span>
                )}
                {isAdmin && safeWork.isPrivate && (
                  <span className="flex items-center gap-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 text-[10px] font-semibold">
                    <EyeOff className="size-2.5" />
                  </span>
                )}
              </div>

              {!infoOnly && canManageWork && (
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => {
                      actions.toggleWorkPin(safeWork.id);
                      toast.success(safeWork.isPinned ? "작품 고정을 해제했어요." : "작품을 상단에 고정했어요! 📌");
                    }}
                  >
                    <Pin className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => {
                      actions.toggleWorkVisibility(safeWork.id);
                      toast.success(safeWork.isPrivate ? "작품을 공개로 전환했어요." : "작품을 비공개로 전환했어요.");
                    }}
                  >
                    {safeWork.isPrivate ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => {
                      onOpenChange(false);
                      navigate({ to: "/edit/$workId", params: { workId: safeWork.id } });
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px] text-destructive hover:text-destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
              {!infoOnly && !isAdmin && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                  onClick={() => setReportOpen(true)}
                >
                  <Flag className="size-3.5" />
                </Button>
              )}
              {!infoOnly && isAdmin && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px] text-amber-400 hover:text-amber-300"
                  onClick={() => { setUserMemoDraft(safeWork?.userMemo ?? ""); setUserMemoOpen(true); }}
                  title="메모"
                >
                  <StickyNote className="size-3.5" />
                  {safeWork?.userMemo && <span className="size-1.5 rounded-full bg-amber-400" />}
                </Button>
              )}
            </div>

            <div
              style={{ height: BANNER_HEIGHT }}
              className="relative mx-4 shrink-0 overflow-hidden rounded-2xl"
            >
              {src ? (
                <img
                  src={src}
                  alt={safeWork.characterName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=";
                  }}
                  className="size-full bg-card object-contain"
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

            <div className="px-5 pt-4">
              <DrawerTitle className="font-display text-xl font-bold leading-snug text-foreground">
                {safeWork.title}
              </DrawerTitle>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-accent-foreground">
                <Heart className="size-3.5 fill-current" /> {safeWork.characterName}
              </p>
            </div>

            <div className="space-y-5 px-5 pb-4 pt-3">
              <DrawerDescription className="whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
                {safeWork.tagline}
              </DrawerDescription>
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  이야기의 시작
                </h3>
                <div className="rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed text-card-foreground/90 [&_em]:text-muted-foreground">
                  <MessageResponse>{safeWork.greeting}</MessageResponse>
                </div>
              </section>
              {safeWork.publicInfo?.trim() && (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    캐릭터 정보
                  </h3>
                  <p className="whitespace-pre-line rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed text-card-foreground/90">
                    {safeWork.publicInfo}
                  </p>
                </section>
              )}
              {safeWork.sideCharacterList && safeWork.sideCharacterList.length > 0 && (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    등장인물
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {safeWork.sideCharacterList.map((char, idx) => (
                      <div key={idx} className="space-y-2 rounded-2xl border border-border bg-card p-3">
                        {char.image && (
                          <img src={char.image} alt={char.name} className="w-full rounded-xl border border-lavender/20" />
                        )}
                        <div>
                          <h4 className="text-sm font-semibold">{char.name}</h4>
                          {char.role && <p className="text-xs text-muted-foreground">{char.role}</p>}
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
              {isAdmin && safeWork.systemPrompt.trim() && (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    상세 성격 · 세계관
                  </h3>
                  <p className="whitespace-pre-line rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed text-card-foreground/90">
                    {safeWork.systemPrompt}
                  </p>
                </section>
              )}
              {isAdmin && (
                <section className="space-y-3 rounded-2xl border border-lavender/20 bg-card p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold">플롯 고정</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {safeWork.plotLocked === false ? "AI가 새로운 설정을 제안할 수 있어요." : "작품의 확정 설정을 유지합니다."}
                      </p>
                    </div>
                    <Switch
                      aria-label="플롯 고정 (AI 임의 설정 변경 차단)"
                      checked={safeWork.plotLocked !== false}
                      onCheckedChange={(plotLocked) => {
                        try {
                          actions.saveWork({ ...safeWork, plotLocked });
                          toast.success(plotLocked ? "플롯 설정을 고정했어요." : "플롯 설정 잠금을 해제했어요.");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "설정을 저장하지 못했어요.");
                        }
                      }}
                    />
                  </div>
                  {safeWork.plotNotes?.trim() && (
                    <div className="border-t border-border/70 pt-3">
                      <h3 className="mb-1.5 text-xs font-semibold text-lavender/80">추가 설정 / 플롯 메모</h3>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-card-foreground/90">{safeWork.plotNotes}</p>
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* 댓글 */}
            <WorkComments workId={safeWork.id} />
            {!infoOnly && (
              <div className="sticky bottom-0 bg-popover px-5 pb-6 pt-2 pb-safe flex gap-2">
                <button
                  type="button"
                  onClick={() => actions.toggleLike(safeWork.id)}
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border transition-colors ${safeWork.liked ? "border-rose-glow/60 bg-rose-glow/15 text-rose-glow" : "border-border bg-card text-muted-foreground hover:text-rose-glow"}`}
                >
                  <Heart className={`size-6 transition-all ${safeWork.liked ? "fill-rose-glow text-rose-glow scale-110" : ""}`} />
                </button>
                <Button
                  variant="rose"
                  size="xl"
                  className="flex-1"
                  onClick={() => {
                    onOpenChange(false);
                    window.setTimeout(() => {
                      navigate({
                        to: "/chat/$workId",
                        params: { workId: safeWork.id },
                        search: { choosePersona: true },
                      });
                    }, 0);
                  }}
                >
                  <MessageCircleHeart /> 대화하기
                </Button>
              </div>
            )}
          </div>
        )}
      </DrawerContent>
      {safeWork && (
        <WorkReportModal
          workId={safeWork.id}
          workTitle={safeWork.title}
          open={reportOpen}
          onOpenChange={setReportOpen}
        />
      )}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>정말 이 작품을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              ‘{safeWork?.title}’ 작품과 함께 나눈 대화 기록도 모두 삭제되며, 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!safeWork) return;
                actions.deleteWork(safeWork.id);
                setConfirmDelete(false);
                onOpenChange(false);
                toast.success("작품을 삭제했어요.");
                navigate({ to: "/" });
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 관리자 메모 Dialog */}
      {isAdmin && safeWork && (
        <Dialog open={memoOpen} onOpenChange={setMemoOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold">📝 관리자 메모</DialogTitle>
            </DialogHeader>
            <Textarea
              value={memoDraft}
              onChange={(e) => setMemoDraft(e.currentTarget.value)}
              placeholder="내부 메모를 입력하세요. 관리자만 볼 수 있습니다."
              className="min-h-28 text-sm resize-none"
            />
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setMemoOpen(false)}>취소</Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const { adminMemo: _old, ...rest } = safeWork;
                  const updated = memoDraft.trim() ? { ...rest, adminMemo: memoDraft.trim() } : rest;
                  actions.saveWork(updated);
                  setMemoOpen(false);
                  toast.success("메모를 저장했어요.");
                }}
              >
                저장
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {safeWork && (
        <Dialog open={userMemoOpen} onOpenChange={setUserMemoOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold">🗒️ 내 메모 — {safeWork.characterName}</DialogTitle>
            </DialogHeader>
            <Textarea
              value={userMemoDraft}
              onChange={(e) => setUserMemoDraft(e.currentTarget.value)}
              placeholder="이 캐릭터에 대한 메모를 적어요. 나만 볼 수 있어요."
              className="min-h-32 text-sm resize-none"
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground">내 기기에만 저장돼요.</p>
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setUserMemoOpen(false)}>취소</Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  actions.setUserMemo(safeWork.id, userMemoDraft);
                  setUserMemoOpen(false);
                  toast.success(userMemoDraft.trim() ? "메모를 저장했어요." : "메모를 삭제했어요.");
                }}
              >
                저장
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Drawer>
  );
}
