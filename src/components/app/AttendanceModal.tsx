import { useEffect, useRef, useState, useCallback } from "react";
import { Zap, Sparkles, Gift } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AdSlotContainer } from "@/components/app/AdSlotContainer";
import { attendanceActions } from "@/lib/attendance";
import { addFreeHearts } from "@/lib/auth";

type Mode = "menu" | "watching" | "done";

interface AttendanceModalProps {
  open: boolean;
  onClose: () => void;
  /** called after hearts are added so parent can refresh */
  onRewarded?: (added: number) => void;
  /** trigger mode: "attendance" = attendance only; "ad" = extra ad watch; "shortage" = no hearts */
  trigger?: "attendance" | "ad" | "shortage" | "menu";
}

const AD_SECONDS = 5;
const ATTENDANCE_REWARD = 3;
const AD_REWARD = 3;

function addHearts(n: number, source: "attendance" | "ad") {
  addFreeHearts(n, source);
}

export function AttendanceModal({
  open,
  onClose,
  onRewarded,
  trigger = "menu",
}: AttendanceModalProps) {
  const [mode, setMode] = useState<Mode>("menu");
  const [watchType, setWatchType] = useState<"attendance" | "ad">("attendance");
  const [countdown, setCountdown] = useState(AD_SECONDS);
  const [canClaim, setCanClaim] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const canAttend = attendanceActions.canAttendToday();
  const adLeft = attendanceActions.adWatchesLeft();

  // Reset to menu when modal opens
  useEffect(() => {
    if (open) {
      setMode("menu");
      setCountdown(AD_SECONDS);
      setCanClaim(false);
    }
  }, [open]);

  // AdMob 보상 콜백
  const handleAdReward = useCallback(() => setCanClaim(true), []);
  const handleAdFailed = useCallback(() => setCanClaim(true), []); // 실패 시도 클레임 허용

  function startWatch(type: "attendance" | "ad") {
    setWatchType(type);
    setMode("watching");
    setCountdown(AD_SECONDS);
    setCanClaim(false);

    // UI 카운트다운 (AdSlotContainer의 autoShow가 실제 광고 처리)
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function claimReward() {
    const reward = watchType === "attendance" ? ATTENDANCE_REWARD : AD_REWARD;
    addHearts(reward, watchType);

    if (watchType === "attendance") {
      attendanceActions.recordAttendance();
    } else {
      attendanceActions.recordAdWatch();
    }

    toast.success(`대화 티켓 +${reward}회가 충전됐어요! 🎉`);
    onRewarded?.(reward);
    setMode("done");
  }

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const title =
    trigger === "shortage"
      ? "대화 티켓이 부족해요"
      : mode === "watching"
        ? "광고 시청 중"
        : "무료 충전";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm gap-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Zap className="size-4 fill-rose-glow text-rose-glow" />
            {title}
          </DialogTitle>
        </DialogHeader>

        {/* 부족 안내 */}
        {trigger === "shortage" && mode === "menu" && (
          <p className="text-sm text-muted-foreground leading-relaxed rounded-lg border border-rose-glow/20 bg-rose-glow/5 px-3 py-2">
            무료 대화 횟수가 부족합니다. 출석체크 또는 광고 시청으로 충전해 주세요.
          </p>
        )}

        {/* 메뉴 화면 */}
        {mode === "menu" && (
          <div className="space-y-3">
            {/* 출석체크 */}
            <div className={`rounded-xl border p-4 space-y-2 ${canAttend ? "border-rose-glow/40 bg-rose-glow/5" : "border-border bg-muted/20 opacity-60"}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    <Sparkles className="size-3.5 text-rose-glow" />
                    오늘 출석체크
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">하루 1회 · 광고 시청 후 +{ATTENDANCE_REWARD}회 충전</p>
                  <p className="text-[10px] text-amber-400 mt-1">⏰ 충전 후 7일간 유효</p>
                </div>
                <Button
                  size="sm"
                  variant={canAttend ? "rose" : "ghost"}
                  disabled={!canAttend}
                  onClick={() => startWatch("attendance")}
                >
                  {canAttend ? "출석하기" : "완료"}
                </Button>
              </div>
            </div>

            {/* 광고 시청 추가 충전 */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2 opacity-70">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    <Gift className="size-3.5 text-rose-glow" />
                    광고 시청 충전
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    정식 출시 후 광고 시청으로 충전할 수 있어요.
                  </p>
                </div>
                <Button size="sm" variant="ghost" disabled>준비 중</Button>
              </div>
            </div>
          </div>
        )}

        {/* 광고 시청 화면 */}
        {mode === "watching" && (
          <div className="space-y-4">
            <AdSlotContainer
              slotType="reward"
              autoShow
              onRewardEarned={handleAdReward}
              onAdFailed={handleAdFailed}
            />
            <div className="text-center space-y-3">
              {!canClaim ? (
                <p className="text-3xl font-bold tabular-nums text-foreground">{countdown}s</p>
              ) : (
                <p className="text-sm font-semibold text-emerald-400">시청 완료! 보상을 받으세요 🎉</p>
              )}
              <Button
                className="w-full"
                variant="rose"
                disabled={!canClaim}
                onClick={claimReward}
              >
                보상 받기 (+{watchType === "attendance" ? ATTENDANCE_REWARD : AD_REWARD}회)
              </Button>
            </div>
          </div>
        )}

        {/* 완료 화면 */}
        {mode === "done" && (
          <div className="text-center space-y-4 py-2">
            <p className="text-4xl">🎉</p>
            <p className="text-sm font-semibold">충전 완료!</p>
            <p className="text-xs text-muted-foreground">
              {watchType === "attendance"
                ? `출석 보상 +${ATTENDANCE_REWARD}회가 추가됐어요.`
                : `광고 시청 보상 +${AD_REWARD}회가 추가됐어요.`}
            </p>
            <Button className="w-full" onClick={onClose}>확인</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
