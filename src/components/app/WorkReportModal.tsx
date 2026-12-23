import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { actions } from "@/lib/store";

const REPORT_REASONS = [
  "저작권·초상권 침해",
  "음란·불법 콘텐츠",
  "명예훼손·혐오 표현",
  "미성년자 유해 콘텐츠",
  "기타",
] as const;

export function WorkReportModal({
  workId,
  workTitle,
  open,
  onOpenChange,
}: {
  workId: string;
  workTitle: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [reason, setReason] = useState<string>("");
  const [detail, setDetail] = useState("");

  function submit() {
    if (!reason) {
      toast.error("신고 사유를 선택해 주세요.");
      return;
    }
    const fullReason = detail.trim() ? `${reason}: ${detail.trim()}` : reason;
    actions.reportWork(workId, fullReason);
    toast.success("신고가 접수됐어요. 해당 작품은 임시 블라인드 처리됩니다.");
    onOpenChange(false);
    setReason("");
    setDetail("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="size-4 text-destructive" /> 작품 신고
          </DialogTitle>
          <DialogDescription className="truncate text-xs">
            《{workTitle}》
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">신고 사유를 선택해 주세요. 접수 즉시 임시 블라인드 처리됩니다.</p>
          <div className="flex flex-wrap gap-2">
            {REPORT_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  reason === r
                    ? "border-destructive bg-destructive/15 text-destructive font-semibold"
                    : "border-border text-muted-foreground hover:border-destructive/50"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="추가 설명 (선택 사항)"
            rows={2}
            maxLength={200}
            className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button variant="destructive" className="flex-1" onClick={submit}>
            신고 접수
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
