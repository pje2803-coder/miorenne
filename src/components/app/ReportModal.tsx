import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  reportActions,
  REPORT_REASON_LABELS,
  type ReportReason,
  type Report,
} from "@/lib/reports";

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  type: "chat" | "work";
  targetId: string;
  targetSummary: string;
  onReported?: (report: Report) => void;
}

const REASONS = Object.entries(REPORT_REASON_LABELS) as [ReportReason, string][];

export function ReportModal({
  open,
  onClose,
  type,
  targetId,
  targetSummary,
  onReported,
}: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState("");

  function handleSubmit() {
    if (!reason) {
      toast.error("신고 사유를 선택해 주세요.");
      return;
    }
    const report = reportActions.addReport({
      type,
      targetId,
      targetSummary,
      reason,
      detail: detail.trim(),
    });
    toast.success("신고가 접수됐어요. 해당 내용은 가려집니다.");
    onReported?.(report);
    setReason(null);
    setDetail("");
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm gap-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Flag className="size-4 text-rose-500" />
            {type === "chat" ? "채팅 메시지 신고" : "작품 신고"}
          </DialogTitle>
        </DialogHeader>

        {/* 대상 미리보기 */}
        <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground leading-relaxed line-clamp-3">
          {targetSummary}
        </div>

        {/* 사유 선택 */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold">신고 사유</Label>
          <div className="space-y-1.5">
            {REASONS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReason(key)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  reason === key
                    ? "border-rose-500/70 bg-rose-500/10 text-rose-400 font-medium"
                    : "border-border bg-transparent text-muted-foreground hover:border-border/80 hover:bg-muted/30"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 상세 사유 */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold">
            상세 내용 <span className="text-muted-foreground font-normal">(선택)</span>
          </Label>
          <Textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="추가로 설명할 내용이 있으면 입력해 주세요."
            className="text-xs resize-none h-20"
            maxLength={500}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={handleSubmit}
            disabled={!reason}
          >
            <Flag className="size-3.5 mr-1" />
            신고 접수
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
