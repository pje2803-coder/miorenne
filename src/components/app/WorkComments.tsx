import { useState, useEffect } from "react";
import { Flag, Eye, Trash2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import {
  addComment,
  deleteComment,
  getComments,
  unblurComment,
  type WorkComment,
} from "@/lib/comments";

export function WorkComments({ workId }: { workId: string }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "creator";
  const [comments, setComments] = useState<WorkComment[]>([]);
  const [authorName, setAuthorName] = useState(user?.nickname ?? "");
  const [content, setContent] = useState("");
  const [unblurred, setUnblurred] = useState<Set<string>>(new Set());

  useEffect(() => {
    setComments(getComments(workId));
  }, [workId]);

  function handleSubmit() {
    if (!content.trim()) return;
    if (content.trim().length < 2) {
      toast.error("댓글을 2자 이상 입력해 주세요.");
      return;
    }
    const comment = addComment(workId, authorName || "익명", content);
    setComments(getComments(workId));
    setContent("");
    if (comment.isBlurred) {
      toast.warning("부적절한 표현이 감지돼 댓글이 블러 처리됐어요.");
    } else {
      toast.success("댓글을 남겼어요 💬");
    }
  }

  function handleDelete(id: string) {
    deleteComment(id);
    setComments(getComments(workId));
    toast.success("댓글을 삭제했어요.");
  }

  function handleUnblur(id: string) {
    unblurComment(id);
    setUnblurred((prev) => new Set([...prev, id]));
    setComments(getComments(workId));
  }

  return (
    <section className="border-t border-border/40 px-5 py-4 space-y-4">
      <div className="flex items-center gap-2">
        <MessageCircle className="size-4 text-rose-400" />
        <h3 className="text-sm font-semibold">댓글 {comments.length > 0 ? `(${comments.length})` : ""}</h3>
      </div>

      {/* 댓글 작성 */}
      <div className="space-y-2">
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          maxLength={20}
          placeholder="닉네임 (선택)"
          className="h-8 w-full rounded-lg border border-border bg-background px-3 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="이 작품에 대한 감상을 남겨 주세요…"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
        />
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">{content.length}/300</span>
          <Button
            type="button"
            size="sm"
            variant="rose"
            className="h-7 px-3 text-xs"
            onClick={handleSubmit}
            disabled={!content.trim()}
          >
            댓글 등록
          </Button>
        </div>
      </div>

      {/* 댓글 목록 */}
      {comments.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          첫 번째 댓글을 남겨 보세요 🌹
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => {
            const isUnblurred = unblurred.has(c.id);
            const showContent = !c.isBlurred || isUnblurred;
            return (
              <li
                key={c.id}
                className="rounded-xl border border-border/50 bg-card/50 px-3 py-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-foreground/80">{c.authorName}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString("ko-KR")}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="text-destructive/60 hover:text-destructive p-0.5 rounded"
                        title="댓글 삭제"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                </div>
                {showContent ? (
                  <p className="text-xs leading-relaxed text-foreground/90 whitespace-pre-wrap">{c.content}</p>
                ) : (
                  <div className="space-y-1">
                    <div className="rounded-lg border border-rose-500/20 bg-rose-900/10 px-3 py-2">
                      <p className="text-[11px] font-semibold flex items-center gap-1 text-rose-400">
                        <Flag className="size-3" /> 부적절한 표현이 감지된 댓글이에요.
                      </p>
                      <button
                        type="button"
                        className="mt-1 text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2"
                        onClick={() => handleUnblur(c.id)}
                      >
                        <Eye className="inline size-3 mr-0.5" />내용 보기
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
